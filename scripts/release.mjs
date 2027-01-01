// Play Store yayını. Ayrıntı: yayin/REHBER.md
//   npm run release:key    yükleme anahtarını bir kez oluşturur (proje klasörünün DIŞINA)
//   npm run release:site   gizlilik sayfasını ve app-ads.txt dosyasını yayin/cikti/site içine yazar
//   npm run release        denetler, testleri çalıştırır, imzalı .aab üretir ve sonucu yeniden denetler
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
const OUT = 'yayin/cikti';
const KEYS = process.env.ANTRENMAN_KEYS ?? join(homedir(), '.antrenman-defteri');
// Windows betiği (anahtar.ps1) .p12 yazar; varsa o kullanılır ki site ve Play aynı anahtarla imzalansın
const STORE = [join(KEYS, 'yukleme-anahtari.p12'), join(KEYS, 'yukleme-anahtari.jks')].find((f) => existsSync(f)) ?? join(KEYS, 'yukleme-anahtari.jks');
const SECRET = join(KEYS, 'parola.txt');
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const stop = (m) => { console.error(`\n✗ ${m}`); process.exit(1); };
const win = process.platform === 'win32';
const run = (cmd, args, options = {}) => {
  console.log(`\n› ${cmd} ${args.join(' ')}`);
  if (spawnSync(cmd, args, { stdio: 'inherit', shell: win, ...options }).status !== 0) stop(`${cmd} başarısız; .aab üretilmedi.`);
};

export function configProblems(r) {
  const bad = [];
  if (!/^ca-app-pub-\d{16}~\d{10}$/.test(r.admobAppId)) bad.push('admobAppId boş veya hatalı (ca-app-pub-…~…)');
  if (!/^ca-app-pub-\d{16}\/\d{10}$/.test(r.rewardedAdUnitId)) bad.push('rewardedAdUnitId boş veya hatalı (ca-app-pub-…/…)');
  if (/3940256099942544/.test(r.admobAppId + r.rewardedAdUnitId)) bad.push('Google TEST kimliği yazılmış; kendi kimliğini yaz');
  if (r.admobAppId && r.rewardedAdUnitId && r.admobAppId.slice(0, 27) !== r.rewardedAdUnitId.slice(0, 27)) bad.push('iki AdMob kimliği farklı hesaplardan');
  if (!/^https:\/\/[^\s/]+\.[^\s]+$/.test(r.privacyPolicyUrl) || /\.pdf$/i.test(r.privacyPolicyUrl)) bad.push('privacyPolicyUrl boş veya hatalı (herkese açık https adresi, PDF olamaz)');
  if (!r.developerName?.trim()) bad.push('developerName boş');
  if (!/^\S+@\S+\.\S+$/.test(r.contactEmail)) bad.push('contactEmail boş veya hatalı');
  return bad;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function site(r) {
  if (!r.developerName || !r.contactEmail) stop('Önce release.config.json içine developerName ve contactEmail yaz.');
  mkdirSync(`${OUT}/site`, { recursive: true });
  const html = readFileSync('yayin/gizlilik.html', 'utf8').replaceAll('{{GELISTIRICI}}', esc(r.developerName)).replaceAll('{{EPOSTA}}', esc(r.contactEmail)).replaceAll('{{TARIH}}', new Date().toISOString().slice(0, 10));
  writeFileSync(`${OUT}/site/index.html`, html);
  const pub = r.admobAppId.match(/pub-\d{16}/)?.[0];
  if (pub) writeFileSync(`${OUT}/site/app-ads.txt`, `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`);
  console.log(`✓ ${OUT}/site hazır${pub ? '' : ' (app-ads.txt için admobAppId gerekli)'}`);
}

function key() {
  if (existsSync(STORE)) stop(`Anahtar zaten var: ${STORE}\n  Üzerine yazılmaz: kaybolan yükleme anahtarı yalnızca Play Console'dan sıfırlanabilir.`);
  mkdirSync(KEYS, { recursive: true, mode: 0o700 });
  const password = randomBytes(24).toString('base64url');
  writeFileSync(SECRET, password, { mode: 0o600 });
  // Parola komut satırında görünmesin diye dosyadan okutulur
  execFileSync('keytool', ['-genkeypair', '-keystore', STORE, '-storetype', 'PKCS12', '-alias', 'yukleme', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000', '-dname', 'CN=Antrenman Defteri', '-storepass:file', SECRET], { stdio: 'inherit' });
  chmodSync(STORE, 0o600);
  console.log(`\n✓ Anahtar: ${STORE}\n✓ Parola : ${SECRET}\n\nBu iki dosyayı güvenli bir yere yedekle. Kimseye gönderme, projeye veya GitHub'a koyma.`);
}

function build(r) {
  const bad = configProblems(r);
  if (bad.length) stop(`release.config.json eksik:\n  - ${bad.join('\n  - ')}`);
  if (!existsSync(STORE) || !existsSync(SECRET)) stop('Yükleme anahtarı yok. Önce: npm run release:key');
  const { version, android } = json('app.json').expo;
  if (json('package.json').version !== version) stop('package.json ve app.json sürümleri farklı.');
  if (!process.argv.includes('--testsiz')) run('npm', ['run', 'check']);
  const password = readFileSync(SECRET, 'utf8').trim();
  const alias = execFileSync('keytool', ['-J-Duser.language=en', '-list', '-v', '-keystore', STORE, '-storetype', 'PKCS12', '-storepass:file', SECRET], { encoding: 'utf8' }).match(/^Alias name: (.+)$/m)?.[1].trim();
  if (!alias) stop('Anahtar dosyası okunamadı.');
  const env = {
    ...process.env, ANTRENMAN_STORE: '1', NODE_ENV: 'production',
    ANTRENMAN_STORE_FILE: STORE, ANTRENMAN_STORE_PASSWORD: password, ANTRENMAN_STORE_ALIAS: alias,
  };
  run('npx', ['expo', 'prebuild', '-p', 'android', '--clean', '--no-install'], { env });
  // ANTRENMAN_GRADLE: ek gradle seçenekleri (ör. --max-workers=2)
  run(win ? 'gradlew.bat' : './gradlew', [':app:bundleRelease', '--console=plain', '-I', '../scripts/signing.init.gradle', ...(process.env.ANTRENMAN_GRADLE?.split(' ') ?? [])], { env, cwd: 'android' });
  run('node', ['scripts/check_release.mjs', '--store']);
  const aab = 'android/app/build/outputs/bundle/release/app-release.aab';
  const cert = execFileSync('keytool', ['-printcert', '-jarfile', aab], { encoding: 'utf8' });
  if (/Android Debug/.test(cert) || !/CN=Antrenman Defteri/.test(cert)) stop('.aab yükleme anahtarıyla imzalanmamış.');
  mkdirSync(OUT, { recursive: true });
  const target = `${OUT}/antrenman-defteri-${version}-${android.versionCode}.aab`;
  copyFileSync(aab, target);
  console.log(`\n✓ ${target}\n  Play Console'a bu dosyayı yükle. Sonraki sürümde app.json içindeki versionCode değerini artır.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = json('release.config.json');
  const job = { key, site: () => site(r), build: () => build(r), config: () => { const b = configProblems(r); if (b.length) stop(b.join('\n✗ ')); console.log('✓ release.config.json tamam'); } }[process.argv[2] ?? 'build'];
  if (!job) stop('Kullanım: release.mjs [key|site|config|build]');
  job();
}
