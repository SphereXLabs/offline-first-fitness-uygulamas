import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUNDLE_VERSION } from '@/services/exerciseLibrary';
import { audit } from '../scripts/check_release.mjs';
import { configProblems } from '../scripts/release.mjs';

const GOOD = { admobAppId: 'ca-app-pub-1234567890123456~1234567890', rewardedAdUnitId: 'ca-app-pub-1234567890123456/1234567890', privacyPolicyUrl: 'https://ornek.github.io/', developerName: 'Örnek', contactEmail: 'iletisim@ornek.com' };
const manifest = (extra = '', app = 'android:allowBackup="false"', ad = 'ca-app-pub-1234567890123456~1234567890') => `<manifest package="com.x"><uses-permission android:name="android.permission.CAMERA"/>${extra}<application ${app}><meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ad}"/><activity android:name="com.x.MainActivity" android:exported="true"></activity></application></manifest>`;

describe('yayın denetimi', () => {
  it('eksik veya test kimlikli yayın bilgisi reddedilir', () => {
    expect(configProblems(GOOD)).toEqual([]);
    expect(configProblems({ admobAppId: '', rewardedAdUnitId: '', privacyPolicyUrl: '', developerName: '', contactEmail: '' })).toHaveLength(5);
    for (const x of [{ admobAppId: 'ca-app-pub-3940256099942544~3347511713' }, { rewardedAdUnitId: 'ca-app-pub-9999999999999999/1234567890' }, { privacyPolicyUrl: 'http://a.com' }, { privacyPolicyUrl: 'https://a.com/x.pdf' }]) expect(configProblems({ ...GOOD, ...x }), JSON.stringify(x)).not.toEqual([]);
  });
  it('manifestteki tehlikeli durumları yakalar', () => {
    expect(audit(manifest(), true)).toEqual([]);
    const bad: [string, RegExp][] = [
      [manifest('<uses-permission android:name="com.google.android.gms.permission.AD_ID"/>'), /AD_ID/], [manifest('', 'android:allowBackup="true"'), /allowBackup/],
      [manifest('', 'android:allowBackup="false" android:debuggable="true"'), /debuggable/], [manifest('', 'android:allowBackup="false" android:usesCleartextTraffic="true"'), /http/],
      [manifest('<service android:name="a.Evil" android:exported="true"/>'), /Evil/], [manifest('<provider android:name="ai.onnxruntime.TelemetryInitializer"/>'), /Telemetry/],
      [manifest('', undefined, 'ca-app-pub-3940256099942544~3347511713'), /TEST/],
    ];
    for (const [xml, why] of bad) expect(audit(xml, true).join()).toMatch(why);
  });
  it('AdMob\'un açılışta kurduğu sınıflar kod küçültmeden korunur', () => {
    const rules = readFileSync('modules/local-reader/android/proguard-rules.pro', 'utf8');
    for (const c of ['androidx.room.RoomDatabase', 'androidx.work.InputMerger', 'androidx.work.ListenableWorker']) expect(rules).toMatch(new RegExp(`-keep class \\* extends ${c.replaceAll('.', '\\.')} \\{ <init>`));
  });
  it('yayın derlemesi yükleme anahtarını init betiğiyle alır', () => {
    const build = readFileSync('scripts/release.mjs', 'utf8'), gradle = readFileSync('scripts/signing.init.gradle', 'utf8');
    // Noktalı ortam değişkeni adlarını kabuk (dash) atar; imza sessizce deneme anahtarına düşer
    expect(build).toContain("'-I', '../scripts/signing.init.gradle'");
    expect(build).not.toContain('ORG_GRADLE_PROJECT_');
    for (const v of ['ANTRENMAN_STORE_FILE', 'ANTRENMAN_STORE_PASSWORD', 'ANTRENMAN_STORE_ALIAS']) for (const f of [build, gradle]) expect(f).toContain(v);
  });
  it('site APK akışı elle başlar, reklamsız derler ve anahtarı yalnızca imza adımına verir', () => {
    const flow = readFileSync('.github/workflows/site-apk.yml', 'utf8');
    expect(flow).toMatch(/^on: workflow_dispatch$/m);
    expect(flow).toContain("ANTRENMAN_REKLAMSIZ: '1'");
    expect(flow).toContain('--draft');
    expect(flow).toContain("e.rewardedUnit!==''");
    const [derle, imzala] = flow.split(/^  imzala:$/m);
    expect(derle).not.toContain('secrets.');
    expect(imzala).not.toMatch(/npm ci|gradlew/);
    expect(imzala.match(/secrets\./g)).toHaveLength(2);
    expect(readFileSync('scripts/anahtar.ps1', 'utf8')).not.toMatch(/Invoke-WebRequest|Invoke-RestMethod|WebClient|curl/);
  });
  it('sürümler tutarlı, mağaza metinleri sınırların içinde', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe(app.version);
    expect(BUNDLE_VERSION).toBeGreaterThan(0);
    for (const f of ['tr', 'en', 'de', 'fr', 'es', 'it', 'pt']) {
      const s = readFileSync(`yayin/magaza-${f}.md`, 'utf8').split(/^\*\*.*$/m).slice(1).map((x) => x.trim());
      expect(s).toHaveLength(4);
      [30, 80, 4000, 500].forEach((max, i) => expect(s[i].length, `${f} ${i}`).toBeLessThanOrEqual(max));
      // Sağlık iddiası ve mağazada yasak övgü sözleri
      expect(s.join(' ')).not.toMatch(/tedavi eder|iyileştir|garanti|kanıtlanmış|en iyi|1 numara|cures?\b|heals?\b|guarantee|#1|best app|heilt|garantiert|guérit|garanti[et]|garantizad|garantit|garantid/i);
    }
  });
  it('depoda anahtar, parola veya kişisel e-posta yok', () => {
    const list = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean);
    expect(list.filter((f) => /\.(jks|keystore|p12|pem|key)$|google-services|service-account|\.env/.test(f))).toEqual([]);
    const text = list.filter((f) => /\.(ts|tsx|js|mjs|json|md|html|kt|xml|gradle|py|txt)$/.test(f) && !/package-lock|assets\/data|generated/.test(f)).map((f) => [f, readFileSync(f, 'utf8')] as const);
    const secret = /-----BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{35}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|[A-Za-z0-9._%+-]+@(?:gmail|hotmail|outlook|yahoo|icloud)\.com/;
    expect(text.filter(([, s]) => secret.test(s)).map(([f]) => f)).toEqual([]);
  });
});
