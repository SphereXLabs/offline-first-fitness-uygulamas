import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pagesToText } from '@/import/layout';
import { guessKind, parseLab } from '@/import/lab';
import { parseWorkout } from '@/import/workout';
import { parseNutrition } from '@/import/nutrition';
import { sampleText } from '@/import/samples';
import { buildMatchIndex } from '@/domain/exerciseMatch';
import { buildFoodIndex, customFood, FOODS, gramsFor, parseFoods, sumItems } from '@/domain/foods';
import { addDays, weekdayOf } from '@/domain/dates';
import { getExercise, getExercises, listExerciseNames } from '@/db/repos/exercises';
import { getNextDay, importProgram, listDayBlocks, listPrograms, setDayWeekdays, listDays, type ImportDay } from '@/db/repos/programs';
import { addFood, importPlan, listFoods, listMeals, listPlans, planMealsFor, readItems, saveMeal, getTarget, activatePlan } from '@/db/repos/nutrition';
import { compareTests, importTest, listMarkers, listResults } from '@/db/repos/progress';
import { listDocs, saveDoc } from '@/db/repos/imports';
import { finishWorkout, getActiveWorkout, getItems, listWorkouts, startWorkout, updateSet } from '@/db/repos/workouts';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { fillDemo } from '@/services/demo';
import { setLang } from '@/i18n';
import { LABS } from './corpus/lab';
import { NUTRITION } from './corpus/nutrition';
import { WORKOUTS } from './corpus/workout';
import { bundle, openTestDb } from './helpers';
import { scoreFoods, scoreLabs, scoreNutrition, scorePhotos, scoreWorkouts, scoreTilt } from './score';

const MONDAY = '2026-03-09';
const toDays = (text: string, names: { id: string; name: string }[]): ImportDay[] =>
  parseWorkout(text, buildMatchIndex(names), (n) => `${n}. Gün`).days.map((d) => ({
    name: d.name, weekdays: d.weekdays,
    blocks: d.items.map((x) => ({ exerciseId: x.exerciseId, name: x.raw, kind: x.kind, phase: x.phase, sets: x.sets, rep_min: x.repMin, rep_max: x.repMax, target_rir: x.rir, target_weight: x.weight, rest_seconds: x.rest ?? 90, duration_min: x.minutes, pace: x.pace, notes: x.notes })),
  }));
const all = (x: number[]) => x[0] / x[1];

describe('okuma doğruluğu (tests/corpus)', () => {
  it('antrenman listeleri', () => {
    const r = scoreWorkouts();
    expect(r.errors).toEqual([]);
    expect(all(r.names)).toBe(1);
    expect(all(r.numbers)).toBe(1);
  });
  it('besin satırları ve beslenme listeleri', () => {
    const [f, n] = [scoreFoods(), scoreNutrition()];
    expect([...f.errors, ...n.errors]).toEqual([]);
  });
  it('kan tahlilleri: tek bir yanlış değere bile izin verilmez', () => expect(scoreLabs().errors).toEqual([]));
  it('fotoğraf: Türk yemeklerinde ilk tahmin ≥ %80, ilk üçte ≥ %90', () => {
    const r = scorePhotos();
    expect(r['türk'].top1).toBeGreaterThanOrEqual(0.8);
    expect(r['türk'].top3).toBeGreaterThanOrEqual(0.9);
    expect(r.food101.top1).toBeGreaterThanOrEqual(0.9);
  });
  it('belge türünü ayırt eder; emin değilse susar', () => {
    const wrong = [...WORKOUTS.map((w) => ['workout', w.name, w.text]), ...NUTRITION.map((w) => ['nutrition', w.name, w.text]), ...LABS.map((w) => ['lab', w.name, w.text])]
      .filter(([kind, , text]) => ![kind, null].includes(guessKind(text)));
    expect(wrong.map((x) => x[1])).toEqual([]);
    expect(guessKind('merhaba nasılsın')).toBeNull();
  });
  it('boş ve anlamsız metin çökertmez', async () => {
    const index = buildMatchIndex(bundle());
    for (const text of ['', '\n\n', '....', '12345', 'a', '🙂 4x', 'Kahvaltı:', '%', '(((', 'x'.repeat(5000)]) {
      expect(() => { parseWorkout(text, index, String); parseNutrition(text, buildFoodIndex()); parseLab(text); guessKind(text); }).not.toThrow();
    }
  });
  it('fotoğraftaki dağınık kutular okuma sırasına dizilir', () => {
    const line = (text: string, x: number, y: number) => ({ text, x: x / 1000, y: y / 1000, w: text.length / 100, h: 0.02 });
    // Tablo: OCR sütun sütun verir, satırlar hafif eğik
    const text = pagesToText([{ lines: [line('Bench press', 10, 100), line('Squat', 10, 140), line('4', 300, 104), line('5', 300, 143), line('8', 380, 106), line('5', 380, 146)] }]);
    expect(text.split('\n').map((l) => l.split(/\t|\s{2,}/))).toEqual([['Bench press', '4', '8'], ['Squat', '5', '5']]);
  });
  it('eğik ve yamuk çekilmiş tabloda satırlar kopmaz', () => {
    const r = scoreTilt();
    expect(r.errors.slice(0, 3)).toEqual([]);
    expect(r.rows[0]).toBe(r.rows[1]);
    expect(r.rows[1]).toBeGreaterThan(1000);
  });
  it.each(['tr', 'en'] as const)('örnek belgeler eksiksiz okunur (%s)', (lang) => {
    setLang(lang);
    try {
      const w = parseWorkout(sampleText('workout'), buildMatchIndex(bundle()), String);
      expect(w.days.map((d) => [d.weekdays, d.items.length])).toEqual([[[0], 3], [[2], 3], [[4], 4]]);
      expect(w.days.flatMap((d) => d.items).filter((x) => !x.sure || !x.exerciseId || x.guessed)).toEqual([]);
      const n = parseNutrition(sampleText('nutrition'), buildFoodIndex());
      expect([n.meals.length, n.target.kcal, n.target.protein, n.meals.flatMap((m) => m.items).filter((x) => x.unsure).length]).toEqual([4, 2200, 160, 0]);
      const l = parseLab(sampleText('lab'));
      expect([l.date, l.rows.length]).toEqual(['2026-03-12', 5]);
    } finally {
      setLang('tr');
    }
  });
});

describe('besin tablosu', () => {
  it('250 gr tavuk göğsü', () => {
    const [x] = parseFoods(buildFoodIndex(), '250gr tavuk göğüsü');
    expect([x.g, x.approx]).toEqual([250, false]);
    const m = sumItems([x]);
    expect(m.kcal).toBe(413); // USDA: pişmiş, derisiz göğüs 165 kcal ve 31 g protein / 100 g
    expect(m.protein).toBeCloseTo(77.5, 0);
  });
  it('kalori makrolarla tutarlıdır', () => {
    // Atwater: 4P + 4K + 9Y. Lif, alkol ve polioller sapma yaratır; kaba hata avı
    const off = FOODS.filter((f) => { const [k, p, c, fat, fib = 0] = f.n; const e = 4 * p + 4 * (c - fib) + 2 * fib + 9 * fat; return Math.abs(e - k) > Math.max(25, k * 0.2); });
    expect(off.map((f) => f.id).filter((id) => !/beer|wine|raki|vodka|whisk|gin|liqueur|cocoa|lemon|vinegar|coffee|tea|spice|cinnamon/.test(id))).toEqual([]);
    expect(new Set(FOODS.map((f) => f.id)).size).toBe(FOODS.length);
    for (const f of FOODS) expect(gramsFor(f, null).g).toBeGreaterThan(0);
  });
  it('kullanıcının besini yerleşikten önce gelir', async () => {
    const db = await openTestDb(false);
    await addFood(db, { name: 'Protein Bar X', kcal: 380, protein: 33, carbs: 38, fat: 12, piece_g: 60 });
    const index = buildFoodIndex((await listFoods(db)).map(customFood));
    const [x] = parseFoods(index, '2 protein bar x');
    expect([x.name, x.g, sumItems([x]).kcal]).toEqual(['Protein Bar X', 120, 456]);
  });
});

describe('antrenman listesi → program → günlük antrenman', () => {
  it('kabul edilen liste etkin program olur ve takvime göre gelir', async () => {
    const db = await openTestDb();
    const id = await importProgram(db, 'Koçum', toDays(sampleText('workout'), await listExerciseNames(db)), true);
    expect((await listPrograms(db)).map((p) => [p.id, p.is_active, p.day_count])).toEqual([[id, 1, 3]]);
    const mon = (await getNextDay(db, MONDAY))!;
    expect([mon.inDays, mon.weekdays, mon.block_count]).toEqual([0, '0', 3]);
    expect((await listDayBlocks(db, mon.id)).map((b) => [b.sets, b.rep_min, b.rep_max, b.target_weight, b.rest_seconds])[0]).toEqual([4, 8, 8, 80, 90]);
    expect((await getNextDay(db, addDays(MONDAY, 1)))!.inDays).toBe(1); // Salı → yarın Çarşamba
    expect((await getNextDay(db, addDays(MONDAY, 5)))!.inDays).toBe(2); // Cumartesi → Pazartesi
    // Başlatılan antrenman listedeki setlerle açılır
    const wid = await startWorkout(db, mon.id);
    const items = await getItems(db, wid, true);
    expect(items.map((i) => i.sets.length)).toEqual([4, 3, 3]);
    await updateSet(db, items[0].sets[0].id, { reps: 8, done: 1 });
    expect(await finishWorkout(db, wid, '')).toBe(true);
    // Bugünkü yapıldıysa sıradaki gösterilir
    await db.run('UPDATE workout SET date = ?', [MONDAY]);
    expect((await getNextDay(db, MONDAY))!.inDays).toBe(2);
    // Hafta günleri kaldırılınca sırayla döner
    for (const d of await listDays(db, id)) await setDayWeekdays(db, d.id, []);
    expect(await getNextDay(db, MONDAY)).toMatchObject({ inDays: null, position: 1 });
  });
  it('kütüphanede olmayan hareket bir kez, özel hareket olarak eklenir; program yarım kalmaz', async () => {
    const db = await openTestDb();
    const day = toDays('Pazartesi\nBench press 4x8', await listExerciseNames(db))[0];
    const own = { ...day.blocks[0], exerciseId: null, name: 'Koçun özel hareketi' };
    await importProgram(db, 'A', [{ ...day, blocks: [own, own] }, { ...day, name: 'B', blocks: [own] }], true);
    expect(await db.all("SELECT name FROM exercise WHERE source = 'custom'")).toEqual([{ name: 'Koçun özel hareketi' }]);
    await expect(importProgram(db, 'Bozuk', [{ ...day, blocks: [{ ...day.blocks[0], exerciseId: 'yok-boyle' }] }], true)).rejects.toThrow();
    expect((await listPrograms(db)).map((p) => [p.name, p.is_active])).toEqual([['A', 1]]);
  });
});

describe('beslenme listesi ve kan testi kaydı', () => {
  it('liste günlere dağılır, işaretlenen öğün besinleriyle günlüğe yazılır', async () => {
    const db = await openTestDb(false);
    const r = parseNutrition(NUTRITION.find((n) => n.name === 'Haftanın günleri')!.text, buildFoodIndex());
    await importPlan(db, 'Diyetisyenim', r.meals.map((m) => ({ ...m, weekday: m.weekdays[0], ...sumItems(m.items) })), { valid_from: MONDAY, pattern: 'regular', kcal: 2000, protein: 150, carbs: null, fat: null, window_start: null, window_end: null });
    const [mon, tue] = [await planMealsFor(db, 0), await planMealsFor(db, 1)];
    expect([mon.length, tue.length, (await planMealsFor(db, 2)).length]).toEqual([2, 2, 0]);
    const p = mon[0];
    await saveMeal(db, null, { name: p.name, date: MONDAY, time: '08:00', kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat, items: readItems(p.items), planItemId: p.id }, false);
    const [log] = await listMeals(db, MONDAY);
    expect([log.plan_item_id, readItems(log.items).map((x) => x.id), log.kcal]).toEqual([p.id, ['egg', 'bread_ww'], p.kcal]);
    expect((await getTarget(db, MONDAY))?.kcal).toBe(2000);
    await activatePlan(db, (await listPlans(db))[0].id, false);
    expect(await planMealsFor(db, 0)).toEqual([]);
  });
  it('rapor kaydedilir, eksik değer türleri eklenir, iki rapor karşılaştırılır', async () => {
    const db = await openTestDb(false);
    const ids = [];
    for (const l of LABS.slice(0, 1).concat({ ...LABS[0], text: LABS[0].text.replace('38,5', '61').replaceAll('12.03.2026', '15.06.2026') })) {
      const r = parseLab(l.text);
      ids.push(await importTest(db, { date: r.date!, lab: r.lab, notes: null }, r.rows));
    }
    const markers = await listMarkers(db);
    expect(new Set(markers.map((m) => m.name)).size).toBe(markers.length);
    const row = compareTests(markers, await listResults(db), ids[0], ids[1]).find((x) => x.marker.name === 'Ferritin')!;
    expect([row.delta, row.newer!.ref]).toEqual([22.5, '30 - 400']);
  });
});

describe('gösterimler', () => {
  it('her görsel kütüphanedeki bir harekete aittir ve dosyası vardır', async () => {
    const db = await openTestDb();
    const src = readFileSync('src/domain/media.generated.ts', 'utf8'); // require() ile dosya yüklenmesin
    const ids = [...new Set([...src.matchAll(/^\s*"([^"]+)": \[/gm)].map((m) => m[1]))];
    expect([...src.matchAll(/require\('@(assets\/[^']+)'\)/g)].filter((m) => !existsSync(m[1]))).toEqual([]);
    expect((await getExercises(db, ids)).length).toBe(ids.length);
    expect(ids.length).toBeGreaterThan(200);
  });
});

describe('örnek veriler ve yedek', () => {
  it.each(['tr', 'en'] as const)('örnek kip her ekranı doldurur (%s)', async (lang) => {
    setLang(lang);
    try {
      const db = await openTestDb();
      await fillDemo(db, MONDAY);
      expect((await getNextDay(db, MONDAY))!.inDays).toBe(0);
      expect((await listWorkouts(db)).length).toBeGreaterThan(10);
      expect((await planMealsFor(db, weekdayOf(MONDAY))).every((m) => m.kcal > 100 && readItems(m.items).every((x) => x.id))).toBe(true);
      expect((await listMeals(db, MONDAY)).length).toBe(2);
      expect(await getActiveWorkout(db)).toBeNull();
      expect((await listResults(db)).length).toBe(6);
    } finally {
      setLang('tr');
    }
  });
  it('yeni tablolar yedekle taşınır; eski sürüm yedeği Türkçe anlatımı silmez', async () => {
    const db = await openTestDb();
    await fillDemo(db, MONDAY);
    await addFood(db, { name: 'X', kcal: 1, protein: 1, carbs: 1, fat: 1, piece_g: null });
    await saveDoc(db, 'lab', 'Rapor', 'Ferritin 5');
    const backup = await createBackup(db);
    const fresh = await openTestDb();
    await restoreBackup(fresh, parseBackup(JSON.stringify(backup)));
    expect((await createBackup(fresh)).tables).toEqual(backup.tables);
    expect((await listDocs(fresh))[0].text).toBe('Ferritin 5');
    // v1 yedeğinde bulunmayan sütun ve tablolar
    const old = JSON.parse(JSON.stringify(backup));
    old.schema = 1;
    for (const k of ['food', 'meal_plan', 'meal_plan_item', 'import_doc']) delete old.tables[k];
    for (const r of old.tables.exercise) { delete r.instructions_tr; delete r.instructions_auto; }
    for (const r of old.tables.meal_log) { delete r.items; delete r.plan_item_id; }
    await restoreBackup(fresh, parseBackup(JSON.stringify(old)));
    expect((await getExercise(fresh, 'Barbell_Squat'))!.instructions.join()).toMatch(/[ğış]/);
    // Bozuk besin listesi ekranı çökertmesin diye baştan reddedilir
    const bad = JSON.parse(JSON.stringify(backup));
    bad.tables.meal_log[0].items = '{';
    await expect(restoreBackup(fresh, parseBackup(JSON.stringify(bad)))).rejects.toThrow();
  });
});
