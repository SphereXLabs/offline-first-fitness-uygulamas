import { DatabaseSync } from 'node:sqlite';
import { afterAll, describe, expect, it } from 'vitest';
import { Database, type RawDriver } from '@/db/database';
import { migrate, MIGRATIONS } from '@/db/schema';
import { getExercise } from '@/db/repos/exercises';
import { buildMatchIndex } from '@/domain/exerciseMatch';
import { buildFoodIndex } from '@/domain/foods';
import { EXTRA_LANGS, setLang } from '@/i18n';
import { guessKind, parseLab } from '@/import/lab';
import { parseNutrition } from '@/import/nutrition';
import { parseWorkout } from '@/import/workout';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { fillDemo } from '@/services/demo';
import { seedLibrary } from '@/services/exerciseLibrary';
import { INTL } from './corpus/intl';
import { bundle, openTestDb, turkish } from './helpers';

afterAll(() => setLang('tr'));

const numbers = (x: unknown): number[] => (typeof x === 'number' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(numbers) : []);

describe.each(EXTRA_LANGS)('%s dilinde zararlı belge', (lang) => {
  const c = INTL[lang];
  const all = (text: string) => {
    setLang(lang);
    const index = buildMatchIndex(bundle()), foods = buildFoodIndex();
    const t = performance.now();
    guessKind(text);
    for (const r of [parseWorkout(text, index, String), parseNutrition(text, foods), parseLab(text)]) expect(numbers(r).every(Number.isFinite)).toBe(true);
    return performance.now() - t;
  };
  const words: Record<string, string> = { de: 'Hähnchenbrust mit Reis und ', fr: "blanc de poulet au four à l'huile ", es: 'pechuga de pollo a la plancha con ', it: 'petto di pollo alla griglia con ', pt: 'peito de frango grelhado com ' };
  it.each([
    ['tek dev satır', () => c.workouts[0].text.replace(/\n/g, ' ').repeat(40).slice(0, 30_000)],
    ['besin zinciri', () => words[lang].repeat(1000)],
    ['boşluklu sayı', () => `250 g ${' '.repeat(20_000)}${words[lang]}`],
    ['bağlaç zinciri', () => 'con com mit avec e et und y '.repeat(1000)],
    ['tekrar sözcükleri', () => '3 Sätze 3 séries 3 series 3 serie x 12 Wdh reps '.repeat(600)],
  ] as [string, () => string][])('%s 3 saniyeyi geçmez', (_, make) => {
    expect(all(make())).toBeLessThan(3000);
  });
  it('listelerin parçalarından üretilen rastgele metinler çökertmez', () => {
    setLang(lang);
    const index = buildMatchIndex(bundle()), foods = buildFoodIndex();
    const parts = [...c.workouts.flatMap((w) => w.text.split(/\s+/)), ...c.foods.flatMap((f) => f[0].split(/\s+/)), '\n', '\t', '(', ')', '½', '1e999', '9'.repeat(400), '__proto__', '\ud800', '0/0', '%'];
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 400; i++) {
      const text = Array.from({ length: 1 + rnd(25) }, () => parts[rnd(parts.length)]).join(rnd(3) ? ' ' : '');
      for (const r of [parseWorkout(text, index, String), parseNutrition(text, foods), parseLab(text)]) expect(numbers(r).every(Number.isFinite), text).toBe(true);
    }
  });
  it('örnek defter dolar, yedeği alınıp başka dilde geri yüklenir', async () => {
    setLang(lang);
    const db = await openTestDb();
    await fillDemo(db, '2026-03-14');
    const b = await createBackup(db);
    expect(b.tables.workout.length).toBeGreaterThan(0);
    setLang('tr');
    const copy = await openTestDb();
    await restoreBackup(copy, parseBackup(JSON.stringify(b)));
    expect((await createBackup(copy)).tables).toEqual(b.tables);
  });
});

describe('1.2.0 sürümünden geçiş', () => {
  const old = () => {
    const s = new DatabaseSync(':memory:');
    const raw: RawDriver = {
      execAsync: async (sql) => s.exec(sql),
      runAsync: async (sql, p) => { const r = s.prepare(sql).run(...p); return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) }; },
      getAllAsync: async (sql, p) => s.prepare(sql).all(...p).map((r) => ({ ...r })) as never,
      getFirstAsync: async (sql, p) => (s.prepare(sql).get(...p) ?? null) as never,
    };
    for (const m of MIGRATIONS.slice(0, 2)) s.exec(m);
    s.exec('PRAGMA user_version = 2');
    return { s, raw };
  };
  it('eski veritabanındaki kayıtlar durur, yeni dillerin adları gelir', async () => {
    const { s, raw } = old();
    const columns = (t: string) => (s.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);
    // Dolu bir defteri eski şemaya kopyala
    const src = await openTestDb();
    await fillDemo(src, '2026-03-14');
    const b = await createBackup(src);
    s.exec('PRAGMA foreign_keys = OFF');
    for (const [table, rows] of Object.entries(b.tables) as [string, Record<string, never>[]][]) {
      const cols = columns(table);
      for (const r of rows) { const k = Object.keys(r).filter((x) => cols.includes(x)); s.prepare(`INSERT OR REPLACE INTO ${table} (${k.join()}) VALUES (${k.map(() => '?').join()})`).run(...k.map((x) => r[x])); }
    }
    const before = Object.fromEntries(['workout', 'workout_item', 'workout_set', 'meal_log', 'lab_result', 'measurement'].filter((t) => columns(t).length).map((t) => [t, s.prepare(`SELECT * FROM ${t}`).all()]));
    expect(before.workout_set.length).toBeGreaterThan(0);
    await migrate(raw);
    const db = new Database(raw);
    await seedLibrary(db, bundle, turkish);
    for (const [t, rows] of Object.entries(before)) expect(s.prepare(`SELECT * FROM ${t}`).all(), t).toEqual(rows);
    setLang('de');
    expect((await getExercise(db, 'Barbell_Squat'))?.nameTr ?? '').not.toBe('');
    expect(s.prepare("SELECT COUNT(*) n FROM exercise WHERE name_de IS NOT NULL").get()).toMatchObject({ n: expect.any(Number) });
    expect((s.prepare("SELECT COUNT(*) n FROM exercise WHERE name_de IS NOT NULL").get() as { n: number }).n).toBeGreaterThan(50);
    setLang('tr');
  });
  it('eski sürümün yedeği (yeni kolonlar yokken) geri yüklenir', async () => {
    const src = await openTestDb();
    await fillDemo(src, '2026-03-14');
    const b = await createBackup(src);
    const text = JSON.stringify(b, (k, v) => (/^name_(de|fr|es|it|pt)$/.test(k) ? undefined : v));
    expect(text).not.toContain('name_de');
    const copy = await openTestDb();
    await restoreBackup(copy, parseBackup(text));
    expect((await createBackup(copy)).tables.workout_set).toEqual(b.tables.workout_set);
  });
});
