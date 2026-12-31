// Derlenmiş uygulamanın birleşik manifestini denetler: izinler, dışa açık bileşenler, güvenlik bayrakları, ölçüm göndericileri, reklam kimliği.
// Kullanım: npm run check-release -- [--store] [<AndroidManifest.xml>]   (yol verilmezse android/ derlemesindekine bakar)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PERMISSIONS = [
  'android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', // hareket listesi, isteğe bağlı reklam
  'android.permission.CAMERA', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE',
  'android.permission.RECEIVE_BOOT_COMPLETED', 'android.permission.WAKE_LOCK', // yerel hatırlatıcılar
  'android.permission.FOREGROUND_SERVICE', // WorkManager
];
/** Dışa açık olabilecek bileşenler: açılış ekranı ve yalnızca sistemin çağırabildikleri (izinle korunur) */
const EXPORTED = [/\.MainActivity$/, /FirebaseInstanceIdReceiver$/, /ProfileInstallReceiver$/, /SystemJobService$/, /DiagnosticsReceiver$/];
const SENDERS = [/TelemetryInitializer/, /TransportBackendDiscovery/, /JobInfoSchedulerService/, /AlarmManagerSchedulerBroadcastReceiver/, /AppMeasurement/, /crashlytics/i];
const TEST_APP = 'ca-app-pub-3940256099942544~3347511713';

export function audit(xml, store = false) {
  const bad = [];
  const attr = (tag, name) => tag.match(new RegExp(`android:${name}="([^"]*)"`))?.[1];
  const id = xml.match(/<manifest\b[^>]*\bpackage="([^"]+)"/)?.[1];
  for (const [tag] of xml.matchAll(/<uses-permission\b[^>]*>/g)) {
    const p = attr(tag, 'name');
    if (!PERMISSIONS.includes(p) && !p.startsWith(`${id}.`)) bad.push(`beklenmeyen izin: ${p}`);
  }
  const app = xml.match(/<application\b[^>]*>/)?.[0] ?? '';
  if (attr(app, 'debuggable') === 'true') bad.push('uygulama hata ayıklanabilir (debuggable)');
  if (attr(app, 'allowBackup') !== 'false') bad.push('allowBackup kapalı değil: kayıtlar buluta kopyalanabilir');
  if (attr(app, 'usesCleartextTraffic') === 'true') bad.push('şifresiz (http) trafiğe izin var');
  for (const [tag] of xml.matchAll(/<(?:activity|activity-alias|service|receiver|provider)\b[^>]*>/g)) {
    const name = attr(tag, 'name');
    if (SENDERS.some((s) => s.test(name))) bad.push(`ölçüm göndericisi: ${name}`);
    if (attr(tag, 'exported') !== 'true') continue;
    if (!EXPORTED.some((e) => e.test(name))) bad.push(`dışa açık bileşen: ${name}`);
    else if (!/MainActivity$/.test(name) && !attr(tag, 'permission')) bad.push(`dışa açık ve izinsiz: ${name}`);
  }
  const ad = xml.match(/com\.google\.android\.gms\.ads\.APPLICATION_ID"\s*android:value="([^"]*)"/)?.[1];
  if (!ad) bad.push('AdMob uygulama kimliği yok: uygulama açılışta kapanır');
  if (store && ad === TEST_APP) bad.push('mağaza derlemesinde Google TEST reklam kimliği var');
  return bad;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const path = args.find((a) => !a.startsWith('--'));
  const find = (dir) => (!existsSync(dir) ? [] : readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? find(p) : f === 'AndroidManifest.xml' ? [p] : []; }));
  const files = path ? [path] : find('android/app/build/intermediates/merged_manifests/release');
  if (!files.length) { console.error('Birleşik manifest yok; önce uygulamayı derle.'); process.exit(2); }
  const bad = [...new Set(files.flatMap((f) => audit(readFileSync(f, 'utf8'), args.includes('--store'))))];
  console.log(bad.length ? bad.map((b) => `✗ ${b}`).join('\n') : '✓ Manifest temiz');
  process.exit(bad.length ? 1 : 0);
}
