import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { guessKind, parseLab } from '@/import/lab';
import { parseNutrition } from '@/import/nutrition';
import { parseWorkout } from '@/import/workout';
import { linesToText } from '@/import/layout';
import { buildMatchIndex, matchExercise } from '@/domain/exerciseMatch';
import { buildFoodIndex, parseFoods } from '@/domain/foods';
import { parseDay } from '@/domain/dates';
import { muscleWikiUrl } from '@/domain/muscleWikiUrl';
import { getExercise, insertCustomExercise, listExerciseNames, searchExercises, setExternalUrl } from '@/db/repos/exercises';
import { addFood, listFoods, listMeals, readItems, saveMeal } from '@/db/repos/nutrition';
import { getSetting } from '@/db/repos/settings';
import { listDocs, saveDoc } from '@/db/repos/imports';
import { importTest, listMarkers } from '@/db/repos/progress';
import { createBackup, parseBackup, restoreBackup, type Backup } from '@/services/backup';
import { fillDemo } from '@/services/demo';
import { parseLibrary, syncLibrary } from '@/services/exerciseLibrary';
import { bundle, openTestDb } from './helpers';

const EVIL = ["'; DROP TABLE workout; --", "' OR '1'='1", '" OR 1=1 --', 'Robert\'); DELETE FROM exercise;--', '%', '_', '\\', '\u0001gizli', '\u202eters', '<script>alert(1)</script>', '${7*7}', '../../../etc/passwd', '😀'.repeat(200), 'ı'.repeat(3000)];

/** Dolu bir defterin yedeği, saldırgan tarafından değiştirilmiş */
async function tampered(change: (t: Record<string, Record<string, unknown>[]>) => void) {
  const db = await openTestDb();
  await fillDemo(db, '2026-03-14');
  const before = await createBackup(db);
  const bad = structuredClone(before);
  change(bad.tables as never);
  const attempt = async () => restoreBackup(db, parseBackup(JSON.stringify(bad)));
  return { db, before, attempt };
}

describe('SQL enjeksiyonu', () => {
  it('kötü niyetli metinler olduğu gibi saklanır, hiçbir tabloyu etkilemez', async () => {
    const db = await openTestDb();
    const count = (await listExerciseNames(db)).length;
    for (const s of EVIL) {
      const id = await insertCustomExercise(db, { name: s, kind: 'strength', muscle: s, equipment: s, atHome: true, atGym: true } as never);
      expect((await getExercise(db, id as never))?.name).toBe(s);
      await searchExercises(db, { query: s, place: null, muscle: s, kind: null, favorites: false });
      await saveMeal(db, null, { date: '2026-03-14', time: '08:00', name: s, kcal: 1, protein: 1, carbs: 1, fat: 1, template_id: null } as never, true);
      await saveDoc(db, 'lab', s, s);
      await importTest(db, { date: '2026-03-14', lab: s, notes: s }, [{ name: s, value: 1, unit: s, ref: s }]);
    }
    expect((await listExerciseNames(db)).length).toBe(count + EVIL.length);
    expect((await listDocs(db)).map((d) => d.text).sort()).toEqual([...EVIL].sort());
    expect((await listMarkers(db)).filter((m) => EVIL.includes(m.name)).length).toBe(EVIL.length);
    expect(await db.get('SELECT COUNT(*) n FROM workout')).toEqual({ n: 0 });
  });
  it('dinamik SQL parçalarında kullanıcı verisi yok (kaynak taraması)', () => {
    // `${...}` içinde yalnızca sabit/kolon listesi olabilir; ad, metin, sorgu, id değeri olamaz
    for (const f of ['exercises', 'programs', 'workouts', 'nutrition', 'progress', 'supplements', 'settings', 'imports']) {
      const src = readFileSync(`src/db/repos/${f}.ts`, 'utf8');
      const sql = [...src.matchAll(/`[^`]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*`/g)].flatMap((m) => [...m[0].matchAll(/\$\{([^}]*)\}/g)].map((x) => x[1]));
      expect(sql.filter((x) => /\b(query|name|text|title|notes|muscle|raw|value)\b(?!s)/.test(x) && !/titleSql/.test(x)), f).toEqual([]);
    }
  });
});

describe('kurcalanmış yedek dosyası', () => {
  it('hareket linki musclewiki dışına yönlendirilemez', async () => {
    for (const url of ['javascript:alert(1)', 'intent://x#Intent;scheme=evil;end', 'file:///data/data/x', 'https://sahte-musclewiki.com/x', 'https://musclewiki.com.evil.io/', 'https://musclewiki.com@evil.io/', 'http://evil.io', 'tel:112', 'content://x']) {
      const { db, attempt } = await tampered((t) => { t.exercise[0].external_url = url; });
      await attempt().catch(() => {});
      const urls = await db.all<{ external_url: string }>('SELECT external_url FROM exercise WHERE external_url IS NOT NULL');
      expect(urls, url).toEqual([]);
      expect(muscleWikiUrl({ name: 'Squat', externalUrl: url })).toMatch(/^https:\/\/www\.google\.com\/search\?q=/);
    }
    const db = await openTestDb();
    const [{ id }] = await listExerciseNames(db);
    await setExternalUrl(db, id, 'https://musclewiki.com/exercise/squat');
    const copy = await openTestDb();
    await restoreBackup(copy, parseBackup(JSON.stringify(await createBackup(db))));
    expect((await getExercise(copy, id))?.externalUrl).toBe('https://musclewiki.com/exercise/squat');
  });
  const cases: [string, (t: Record<string, Record<string, any>[]>) => void][] = [
    ['sayı yerine metin', (t) => { t.workout_set[0].weight = 'abc'; }],
    ['sayı yerine metin (besin)', (t) => { t.meal_log[0].kcal = 'çok'; }],
    ['bozuk tarih', (t) => { t.workout[0].date = 'dün'; }],
    ['öğün besinleri nesne değil', (t) => { t.meal_log[0].items = '[null]'; }],
    ['öğün besin değerleri eksik', (t) => { t.meal_log[0].items = '[{"name":"x","g":1}]'; }],
    ['hatırlatıcı ayarı null', (t) => { t.setting = [{ key: 'reminders', value: 'null' }]; }],
    ['hatırlatıcı saati bozuk', (t) => { t.setting = [{ key: 'reminders', value: '{"main_meal":{"enabled":true,"time":5}}' }]; }],
    ['kas listesi metin değil', (t) => { t.exercise[0].primary_muscles = '[{"a":1}]'; }],
    ['olmayan harekete bağlı set', (t) => { t.workout_item[0].exercise_id = 'yok'; }],
    ['izinsiz tür', (t) => { t.workout_item[0].kind = 'evil'; }],
  ];
  it.each(cases)('%s → reddedilir, eldeki veri değişmez', async (_, change) => {
    const { db, before, attempt } = await tampered(change);
    await expect(attempt()).rejects.toThrow();
    expect((await createBackup(db)).tables).toEqual(before.tables);
    expect(typeof (await getSetting(db, 'reminders'))).toBe('object');
  });
  it('fazladan tablo, kolon ve prototip kirletme etkisizdir', async () => {
    const { db, before } = await tampered(() => {});
    const text = JSON.stringify(before).replace('"tables":{', '"__proto__":{"admin":1},"tables":{"__proto__":{"x":[1]},"sqlite_master":[{"sql":"x"}],')
      .replace('"workout":[{', '"workout":[{"id\\") ; DROP TABLE food;--":1,"__proto__":{"y":1},');
    await (async () => restoreBackup(db, parseBackup(text)))().catch(() => {});
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
    expect(({} as Record<string, unknown>).y).toBeUndefined();
    expect((await createBackup(db)).tables.food).toEqual(before.tables.food);
  });
  it('tarihi bozuk yedek reddedilir', async () => {
    const { before } = await tampered(() => {});
    expect(() => parseBackup(JSON.stringify({ ...before, exportedAt: 'x' }))).toThrow();
    expect(() => parseBackup(JSON.stringify({ ...before, exportedAt: undefined }))).toThrow();
  });
  it('kütüphane hareketinin kimliği ele geçirilemez', async () => {
    const { db, attempt } = await tampered((t) => { const e = t.exercise.find((x) => x.source === 'library')!; e.source = 'custom'; });
    const before = (await listExerciseNames(db)).length;
    await attempt().catch(() => {});
    await db.run("DELETE FROM exercise WHERE source = 'custom'").catch(() => {});
    expect((await listExerciseNames(db)).length).toBeGreaterThanOrEqual(before);
  });
});

describe('uzaktan gelen hareket listesi', () => {
  it('bozuk, küçültülmüş veya dev yanıt mevcut kütüphaneyi değiştirmez', async () => {
    const db = await openTestDb();
    const before = await db.all('SELECT * FROM exercise ORDER BY id');
    const reply = (body: string, ok = true) => (async () => new Response(body, { status: ok ? 200 : 500 })) as unknown as typeof fetch;
    for (const f of [reply('{'), reply('[]'), reply('{"a":1}'), reply(JSON.stringify(bundle().slice(0, 100))), reply('', false), (async () => { throw new Error('ağ'); }) as unknown as typeof fetch, reply(' '.repeat(11e6) + JSON.stringify(bundle()))])
      await expect(syncLibrary(db, f)).rejects.toThrow();
    expect(await db.all('SELECT * FROM exercise ORDER BY id')).toEqual(before);
  });
  it('kullanıcının kendi hareketinin üstüne yazamaz; aşırı uzun metin kırpılır', () => {
    const list = parseLibrary([...bundle(), { ...bundle()[0], id: 'custom:1' }, { ...bundle()[0], id: 'uzun', name: 'x'.repeat(1e5), instructions: Array(1e4).fill('y'.repeat(1e4)) }]);
    expect(list.some((e) => e.id.startsWith('custom:'))).toBe(false);
    expect(JSON.stringify(list.find((e) => e.id === 'uzun') ?? '').length).toBeLessThan(200_000);
  });
});

describe('zararlı belge (hizmet engelleme)', () => {
  const index = buildMatchIndex(bundle());
  const foods = buildFoodIndex();
  const all = (text: string) => {
    guessKind(text);
    // Okunan hiçbir sayı NaN veya sonsuz olamaz: veritabanına yazılamaz, toplamları bozar
    const numbers = (x: unknown): number[] => (typeof x === 'number' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(numbers) : []);
    for (const r of [parseWorkout(text, index, String), parseNutrition(text, foods), parseLab(text)]) if (!numbers(r).every(Number.isFinite)) throw new Error(`sonlu değil: ${text.slice(0, 200)}`);
  };
  const slow: [string, string][] = [
    ['uzun rakam', '1'.repeat(20000)], ['tireli sayılar', '1-'.repeat(10000)], ['virgüllü sayılar', '1,'.repeat(10000)], ['boşluk', `4${' '.repeat(20000)}x`],
    ['x zinciri', '3x'.repeat(8000)], ['parantez', '('.repeat(20000)], ['kapanmayan parantez', '(a'.repeat(10000)], ['eğik çizgi', '1/'.repeat(10000)], ['sekme', '\t'.repeat(20000)],
    ['tek dev satır', 'bench press 4x8 80 kg '.repeat(1500)], ['besin zinciri', '250 gr tavuk göğsü, '.repeat(1500)], ['tahlil zinciri', 'Ferritin 38 ng/mL 30 - 400 '.repeat(1500)],
    ['çok satır', 'Bench press 4x8\n'.repeat(5000)], ['çok öğün', 'Kahvaltı 08:00\n2 yumurta\n'.repeat(2500)], ['birimler', 'mg/dL '.repeat(5000)],
  ];
  it.each(slow)('%s 3 saniyeyi geçmez', (_, text) => {
    const t = performance.now();
    all(text);
    expect(performance.now() - t).toBeLessThan(3000);
  });
  it.each([11, 222, 3333, 44444, 555555, 6666666])('rastgele 500 metin hiçbir okuyucuyu çökertmez (tohum %i)', (start) => {
    let seed = start;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const parts = ['Bench press', '4x8', '80 kg', '\t', '\n', ' ', '1.', 'Pazartesi', 'Kahvaltı', '2 yumurta', '½', '%', '/', '-', '(', ')', 'ng/mL', 'Ferritin', '38,5', '\u0000', '\u0001', '😀', '\ud800', '__proto__', 'constructor', 'toString', '99999999999999999999', '1/0', '0/0', 'gr', 'yumurta', '9'.repeat(400), '-0', '1e999', '::', 'x', 'İ', 'ı', '<', '>', '"'];
    for (let i = 0; i < 500; i++) all(Array.from({ length: 1 + rnd(25) }, () => parts[rnd(parts.length)]).join(rnd(2) ? ' ' : ''));
  });
  it('nesne özelliklerinin adı veri sanılmaz', () => {
    for (const w of ['__proto__', 'constructor', 'valueOf', 'hasOwnProperty']) {
      expect(matchExercise(index, w).filter((m: { score: number }) => m.score > 0.9)).toEqual([]);
      expect(parseFoods(foods, `100 g ${w}`).filter((x) => x.id !== null && !x.unsure), w).toEqual([]);
    }
    expect(parseDay('99.99.9999')).toBeNull();
  });
  it('bozuk OCR konumları çökertmez', () => {
    const bad = [NaN, Infinity, -1, 0, 1e9];
    const lines = bad.flatMap((x) => bad.map((y) => ({ text: 'a', x, y, w: y, h: x, slope: y })));
    expect(() => linesToText(lines)).not.toThrow();
    const t = performance.now();
    linesToText(Array.from({ length: 1500 }, (_, i) => ({ text: 'satır', x: (i % 5) / 5, y: i / 1500, w: 0.1, h: 0.02 })));
    expect(performance.now() - t).toBeLessThan(3000);
  });
});

describe('veri sızıntısı', () => {
  it('kaynakta yalnızca bilinen adresler var', () => {
    const { execSync } = require('node:child_process') as typeof import('node:child_process');
    const hosts = [...execSync("grep -rhoE \"https?://[A-Za-z0-9.-]+\" src modules/local-reader/android/src").toString().matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g)].map((m) => m[1]);
    const allowed = ['raw.githubusercontent.com', 'www.google.com', 'musclewiki.com', 'github.com', 'wger.de', 'fdc.nal.usda.gov', 'huggingface.co', 'developers.google.com', 'schemas.android.com', 'creativecommons.org', 'policies.google.com'];
    expect([...new Set(hosts)].filter((h) => !allowed.includes(h))).toEqual([]);
    const fetches = execSync("grep -rlE '\\bfetch\\b|XMLHttpRequest|WebSocket|HttpURLConnection|okhttp' src modules/local-reader/android/src || true").toString().trim().split('\n').filter(Boolean);
    expect(fetches).toEqual(['src/services/exerciseLibrary.ts']);
  });
  it('kayıtlar günlüğe (logcat) yazılmaz', () => {
    const { execSync } = require('node:child_process') as typeof import('node:child_process');
    expect(execSync("grep -rnE 'console\\.|Log\\.[dviwe]\\(|println' src modules/local-reader/android/src | grep -v __DEV__ || true").toString()).toBe('');
  });
  it('yedek dosyasında cihaz ayarları yok, demo verisi karışmaz', async () => {
    const db = await openTestDb();
    const b: Backup = await createBackup(db);
    expect(b.tables.setting.map((r) => r.key)).not.toContain('language');
    expect(b.tables.workout).toEqual([]);
    expect(await listFoods(db)).toEqual([]);
    expect(await listMeals(db, '2026-03-14')).toEqual([]);
    expect(readItems(null)).toEqual([]);
    expect(addFood).toBeTypeOf('function');
  });
});
