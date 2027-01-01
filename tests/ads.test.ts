import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCENTS, activeAccent, daysLeft, extend, isOpen } from '@/domain/accents';
import { getSetting, setSetting } from '@/db/repos/settings';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { files } from './i18nKeys';
import { openTestDb } from './helpers';

const DAY = 86_400_000;
const NOW = Date.parse('2026-03-14T10:00:00Z');

describe('renk ödülü', () => {
  it('7 gün açar, üst üste eklenir, 30 günü geçmez', () => {
    expect(extend(0, NOW)).toBe(NOW + 7 * DAY);
    expect(extend(NOW + 2 * DAY, NOW)).toBe(NOW + 9 * DAY);
    expect(extend(NOW + 29 * DAY, NOW)).toBe(NOW + 30 * DAY);
    expect(extend(NOW + 900 * DAY, NOW)).toBe(NOW + 30 * DAY); // saat geri alınmış
    expect(daysLeft(NOW + 6.2 * DAY, NOW)).toBe(7);
    expect(daysLeft(NOW - DAY, NOW)).toBe(0);
    expect(isOpen(NOW, NOW)).toBe(false);
  });
  it('süre bitince veya değer bozuksa sarıya döner', () => {
    expect(activeAccent('violet', NOW + 1, NOW)).toBe('violet');
    expect(activeAccent('violet', NOW - 1, NOW)).toBe('yellow');
    for (const bad of ['constructor', '__proto__', '', '#fff']) expect(activeAccent(bad, NOW + 1, NOW)).toBe('yellow');
  });
  it('her renkte düğme yazısı okunur (karşıtlık ≥ 4,5)', () => {
    const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const c of Object.values(ACCENTS)) for (const other of ['#1B1503', '#0F1214', '#181D20']) expect(ratio(c, other), `${c} ${other}`).toBeGreaterThanOrEqual(4.5);
  });
  it('yedekle taşınmaz ve geri yüklemede kaybolmaz', async () => {
    const [a, b] = [await openTestDb(), await openTestDb()];
    await setSetting(a, 'colors_until', NOW);
    const backup = await createBackup(a);
    expect(backup.tables.setting).toEqual([]);
    backup.tables.setting.push({ key: 'colors_until', value: '9999999999999' });
    await restoreBackup(b, parseBackup(JSON.stringify(backup)));
    expect(await getSetting(b, 'colors_until')).toBe(0);
    await restoreBackup(a, parseBackup(JSON.stringify(await createBackup(b))));
    expect(await getSetting(a, 'colors_until')).toBe(NOW);
  });
});

describe('reklam akışı (sahte SDK)', () => {
  const calls: unknown[][] = [];
  let play: (fire: (e: string) => void) => void;
  let canRequestAds = true;
  let gather: () => Promise<unknown>;
  const lib = {
    default: () => ({ setRequestConfiguration: async (x: unknown) => { calls.push(['config', x]); }, initialize: async () => { calls.push(['init']); } }),
    MaxAdContentRating: { PG: 'PG' }, AdEventType: { CLOSED: 'closed', ERROR: 'error' }, RewardedAdEventType: { LOADED: 'loaded', EARNED_REWARD: 'earned' },
    AdsConsent: { gatherConsent: () => { calls.push(['consent']); return gather(); }, getConsentInfo: async () => ({ canRequestAds }) },
    RewardedAd: { createForAdRequest: (unit: string, options: unknown) => {
      calls.push(['request', unit, options]);
      const on: Record<string, () => void> = {};
      return { addAdEventListener: (e: string, f: () => void) => { on[e] = f; }, removeAllListeners: () => {}, load: () => play((e) => on[e]?.()), show: async () => { calls.push(['show']); } };
    } },
  };
  beforeEach(() => {
    calls.length = 0; canRequestAds = true; gather = async () => ({ canRequestAds });
    vi.resetModules();
    vi.doMock('expo-constants', () => ({ default: { expoConfig: { extra: { rewardedUnit: 'birim', testAds: true, privacyUrl: null } } } }));
  });
  afterEach(() => { vi.useRealTimers(); });
  // Servis SDK'yı `require` ile tembel yükler; test aynı kapıdan sahtesini verir
  const service = async () => {
    const ts = await import('typescript');
    const js = ts.transpileModule(readFileSync('src/services/ads.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    const mod = { exports: {} as typeof import('@/services/ads') };
    const constants = await import('expo-constants');
    new Function('exports', 'module', 'require', js)(mod.exports, mod, (id: string) => (id === 'expo-constants' ? { __esModule: true, ...constants } : (calls.push(['sdk']), lib)));
    return mod.exports;
  };
  it('düğmeye basılmadan SDK yüklenmez; onay başlatmadan önce alınır; kullanıcı verisi gönderilmez', async () => {
    const s = await service();
    expect(calls).toEqual([]);
    play = (fire) => { fire('loaded'); fire('earned'); fire('closed'); };
    expect(await s.watchRewarded()).toBe('earned');
    expect(calls).toEqual([['sdk'], ['consent'], ['config', { maxAdContentRating: 'PG' }], ['init'], ['request', 'birim', { requestNonPersonalizedAdsOnly: true }], ['show']]);
  });
  it('yarıda kapatılırsa, reklam yoksa ve onay yoksa ödül verilmez', async () => {
    const s = await service();
    play = (fire) => { fire('loaded'); fire('closed'); };
    expect(await s.watchRewarded()).toBe('closed');
    play = (fire) => fire('error');
    expect(await s.watchRewarded()).toBe('empty');
    calls.length = 0; canRequestAds = false;
    expect(await s.watchRewarded()).toBe('consent');
    gather = async () => { throw new Error('ağ yok'); };
    expect(await s.watchRewarded()).toBe('empty');
    expect(calls.some(([c]) => c === 'init' || c === 'request')).toBe(false);
  });
  it('yanıt gelmezse sonsuza dek beklemez', async () => {
    vi.useFakeTimers();
    const s = await service();
    play = () => {};
    const r = s.watchRewarded();
    await vi.advanceTimersByTimeAsync(26_000);
    expect(await r).toBe('empty');
  });
});

describe('reklam ayarları', () => {
  const require = createRequire(import.meta.url);
  const config = (store: boolean, ids: object) => {
    const release = require('../release.config.json');
    const saved = { ...release };
    Object.assign(release, { admobAppId: '', rewardedAdUnitId: '' }, ids);
    process.env.ANTRENMAN_STORE = store ? '1' : '';
    try { return require('../app.config.js')({ config: { plugins: [] } }); } finally { Object.assign(release, saved); delete process.env.ANTRENMAN_STORE; }
  };
  const REAL = { admobAppId: 'ca-app-pub-1~2', rewardedAdUnitId: 'ca-app-pub-1/3' };
  it('deneme derlemesi gerçek kimliği asla kullanmaz; mağaza derlemesi kimliksiz reklam göstermez', () => {
    expect(JSON.stringify(config(false, REAL))).not.toContain('ca-app-pub-1');
    expect(config(false, REAL).extra).toMatchObject({ testAds: true });
    expect(config(true, REAL).extra).toMatchObject({ rewardedUnit: 'ca-app-pub-1/3', testAds: false });
    expect(config(true, REAL).plugins[0][1]).toMatchObject({ androidAppId: 'ca-app-pub-1~2', delayAppMeasurementInit: true });
    expect(config(true, {}).extra.rewardedUnit).toBe('');
  });
  it('SDK tek dosyadan kullanılır; ekran yalnızca renk ekranıdır', () => {
    expect(files('src').filter((f) => /google-mobile-ads/.test(readFileSync(f, 'utf8')))).toEqual(['src/services/ads.ts']);
    expect(files('src').filter((f) => /watchRewarded\(/.test(readFileSync(f, 'utf8'))).sort()).toEqual(['src/app/colors.tsx', 'src/services/ads.ts']);
  });
  it('reklam metninde AdMob\'un yasakladığı teşvik ifadeleri yok', () => {
    const text = readFileSync('src/app/colors.tsx', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') + readFileSync('src/domain/guide.ts', 'utf8');
    expect(text).not.toMatch(/destek ol|bize destek|reklama tıkla|support us/i);
  });
  it('reklamsız (site) derlemede reklam birimi yoktur ve ekranlar reklamı koşula bağlar', () => {
    const require = createRequire(import.meta.url);
    process.env.ANTRENMAN_REKLAMSIZ = '1';
    // Uygulamaya giren hâli: Expo'nun kendi dönüşümünden geçmiş ayar
    try { expect(require('expo/config').getConfig(process.cwd(), { isPublicConfig: true, skipSDKVersionRequirement: true }).exp.extra.rewardedUnit).toBe(''); } finally { delete process.env.ANTRENMAN_REKLAMSIZ; }
    for (const f of ['src/app/colors.tsx', 'src/app/settings.tsx', 'src/app/guide.tsx', 'src/app/_layout.tsx']) expect(readFileSync(f, 'utf8')).toMatch(/adsAvailable (&&|\|\||\?)/);
    expect(activeAccent('pink', Infinity, NOW)).toBe('pink');
  });
});
