import { describe, expect, it } from 'vitest';
import { parseDay, parseTime, addDays } from '@/domain/dates';
import { EXERCISE_NAMES_TR } from '@/domain/exerciseNames';
import { QUICK_CARDIO } from '@/domain/labels';
import { fold, parseNum } from '@/domain/text';
import { getExercise, searchExercises, setFavorite, setPlaces, createCustomExercise } from '@/db/repos/exercises';
import { addBlock, createProgram, getNextDay, listBlocks, listDays, moveBlock, deleteProgram } from '@/db/repos/programs';
import { addSet, finishWorkout, getActiveWorkout, getItems, listWorkouts, startWorkout, updateSet } from '@/db/repos/workouts';
import { getTarget, saveTarget, saveMeal, listTemplates, logTemplate, listMeals, sumMeals } from '@/db/repos/nutrition';
import { findOverlaps, listSupplements, saveSupplement, setTaken, listTaken } from '@/db/repos/supplements';
import { compareTests, listMarkers, listResults, saveTest } from '@/db/repos/progress';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { BUNDLE_VERSION, parseLibrary, syncLibrary, seedLibrary } from '@/services/exerciseLibrary';
import { getSetting, setSetting } from '@/db/repos/settings';
import { bundle, openTestDb, turkish } from './helpers';

const BENCH = 'Barbell_Bench_Press_-_Medium_Grip';
const target = (valid_from: string, kcal: number) => ({ valid_from, kcal, pattern: 'omad' as const, protein: 150, carbs: null, fat: null, window_start: '18:00', window_end: '19:00' });
const supp = (name: string, ingredients: string[]) => ({ name, ingredients, dose: null, intake: 'any' as const, note: null, is_active: 1, timings: ['bedtime' as const] });

describe('ayrıştırma', () => {
  it('sayı, tarih, saat', () => {
    expect([parseNum('72,5'), parseNum('72.'), parseNum(''), parseNum('.'), parseNum('1,2,3'), parseNum('-5')]).toEqual([72.5, 72, null, null, null, null]);
    expect([parseDay('5.3.2026'), parseDay('31.02.2026'), parseDay('x')]).toEqual(['2026-03-05', null, null]);
    expect([parseTime('7:05'), parseTime('0705'), parseTime('24:00')]).toEqual(['07:05', '07:05', null]);
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(fold('Göğüs İTİŞ-ışık')).toBe('gogus itis isik');
  });
});

describe('egzersiz kütüphanesi', () => {
  it('Türkçe adlar ve hızlı kardiyo gerçek kayıtlara bağlı', () => {
    const ids = new Set(bundle().map((e: { id: string }) => e.id));
    expect([...Object.keys(EXERCISE_NAMES_TR), ...QUICK_CARDIO.map((c) => c.id)].filter((id) => !ids.has(id))).toEqual([]);
  });
  it('Türkçe arar, Ev/Salon filtreler', async () => {
    const db = await openTestDb();
    expect((await searchExercises(db, { query: 'göğüs PRESS barbell' })).map((e) => e.id)).toContain(BENCH);
    expect((await searchExercises(db, { query: 'göğüs press barbell', place: 'home' })).map((e) => e.id)).not.toContain(BENCH);
    expect((await searchExercises(db, { query: 'şınav', place: 'home' })).map((e) => e.id)).toContain('Pushups');
  });
  it('eşitleme etiketi, favoriyi ve özel hareketi korur; ağ/bozuk veri hatasında kütüphane kalır', async () => {
    const db = await openTestDb();
    await setPlaces(db, BENCH, true, false);
    await setFavorite(db, BENCH, true);
    const custom = await createCustomExercise(db, { name: 'Çanta row', kind: 'strength', muscle: 'lats', equipment: null, atHome: true, atGym: false });
    const remote = bundle();
    remote.find((e: { id: string }) => e.id === BENCH).name = 'Yeni Ad';
    const ok = (async () => new Response(JSON.stringify(remote))) as typeof fetch;
    await syncLibrary(db, ok);
    expect(await getExercise(db, BENCH)).toMatchObject({ name: 'Yeni Ad', atHome: true, atGym: false, isFavorite: true });
    expect(await getExercise(db, custom)).toMatchObject({ name: 'Çanta row' });
    await expect(syncLibrary(db, (async () => new Response('[]')) as typeof fetch)).rejects.toThrow();
    await expect(syncLibrary(db, (async () => new Response('', { status: 500 })) as typeof fetch)).rejects.toThrow();
    expect((await searchExercises(db, {}, 9999)).length).toBe(remote.length + 1);
    expect(() => parseLibrary({})).toThrow();
  });
});

describe('antrenman', () => {
  it('programdan başlar, geçmişten ağırlık doldurur, sıradaki güne geçer', async () => {
    const db = await openTestDb();
    const pid = await createProgram(db, 'P', 'full_body');
    const [a, b] = await listDays(db, pid);
    await addBlock(db, a.id, BENCH);
    await addBlock(db, a.id, 'Barbell_Squat');
    await addBlock(db, a.id, 'Bicycling_Stationary', 'warmup');
    let blocks = await listBlocks(db, pid);
    expect(blocks.map((x) => x.exercise_id)).toEqual(['Bicycling_Stationary', BENCH, 'Barbell_Squat']);
    await moveBlock(db, blocks[2].id, -1);
    blocks = await listBlocks(db, pid);
    expect(blocks.map((x) => x.exercise_id)).toEqual(['Bicycling_Stationary', 'Barbell_Squat', BENCH]);

    expect((await getNextDay(db))?.id).toBe(a.id);
    const w = await startWorkout(db, a.id);
    expect(await startWorkout(db, b.id)).toBe(w); // ikinci antrenman açılmaz
    const items = await getItems(db, w);
    const bench = items.find((i) => i.exercise_id === BENCH)!;
    await updateSet(db, bench.sets[0].id, { weight: 62.5, reps: 8, rir: 2, done: 1 });
    await addSet(db, bench.id);
    expect(await finishWorkout(db, w, 'iyi')).toBe(true);
    const done = await getItems(db, w);
    expect(done.map((i) => [i.exercise_id, i.sets.length])).toEqual([[BENCH, 1]]);
    expect((await listWorkouts(db))[0]).toMatchObject({ set_count: 1, volume: 500, notes: 'iyi' });
    expect((await getNextDay(db))?.id).toBe(b.id);

    const w2 = await startWorkout(db, a.id);
    const again = (await getItems(db, w2, true)).find((i) => i.exercise_id === BENCH)!;
    expect(again.sets.map((s) => s.weight)).toEqual([62.5, 62.5, 62.5]);
    expect(again.previous).toHaveLength(1);
    expect(await finishWorkout(db, w2, '')).toBe(false); // hiç set yapılmadı → iz kalmaz
    expect(await getActiveWorkout(db)).toBeNull();

    await deleteProgram(db, pid);
    expect(await listWorkouts(db)).toHaveLength(1); // program silinse de geçmiş kalır
  });
  it('eşzamanlı yazmalar çakışmaz', async () => {
    const db = await openTestDb();
    await Promise.all([1, 2, 3, 4].map((i) => createProgram(db, `P${i}`, 'split')));
    const [{ n }] = await db.all<{ n: number }>('SELECT COUNT(*) n FROM program WHERE is_active = 1');
    expect(n).toBe(1);
  });
});

describe('beslenme ve supplement', () => {
  it('hedef güne göre seçilir, şablon tek adımda eklenir', async () => {
    const db = await openTestDb(false);
    await saveTarget(db, target('2026-01-10', 2000));
    await saveTarget(db, target('2026-02-01', 1800));
    const kcal = async (d: string) => (await getTarget(db, d))?.kcal;
    expect([await kcal('2026-01-01'), await kcal('2026-01-31'), await kcal('2026-02-01'), await kcal('2026-05-01')]).toEqual([2000, 2000, 1800, 1800]);
    await saveMeal(db, null, { name: 'Yulaf', date: '2026-02-01', time: '09:00', kcal: 400, protein: 30, carbs: 50, fat: 8 }, true);
    const [tpl] = await listTemplates(db);
    await logTemplate(db, tpl.id, '2026-02-01', '12:00');
    expect(sumMeals(await listMeals(db, '2026-02-01'))).toEqual({ kcal: 800, protein: 60, carbs: 100, fat: 16 });
  });
  it('ZMA + magnezyum örtüşmesini yakalar; not düzenlenir/gizlenir', async () => {
    const db = await openTestDb(false);
    await saveSupplement(db, null, supp('ZMA', ['Çinko', 'Magnezyum', 'B6']));
    const id = await saveSupplement(db, null, supp('Magnezyum bisglisinat', ['magnezyum', 'Magnezyum ']));
    const list = await listSupplements(db);
    const [o, ...rest] = findOverlaps(list, []);
    expect(rest).toEqual([]);
    expect(o).toMatchObject({ ingredient: 'magnezyum', isCustom: false });
    expect(findOverlaps(list, [{ ingredient: 'magnezyum', text: 'Benim notum', is_hidden: 1 }])[0]).toMatchObject({ text: 'Benim notum', isHidden: true });
    expect(findOverlaps(list.map((s) => ({ ...s, is_active: Number(s.id !== id) })), [])).toEqual([]);
    await setTaken(db, id, 'bedtime', '2026-01-01', true);
    await setTaken(db, id, 'bedtime', '2026-01-01', true);
    expect([...(await listTaken(db, '2026-01-01'))]).toEqual([`${id}:bedtime`]);
  });
});

describe('kan testi', () => {
  it('farkı yalnızca birim aynıysa hesaplar', async () => {
    const db = await openTestDb(false);
    const [fer, dvit] = await listMarkers(db);
    const t1 = await saveTest(db, null, { date: '2026-01-01', lab: null, notes: null }, [{ marker_id: fer.id, value: 40, unit: 'ng/mL' }, { marker_id: dvit.id, value: 20, unit: 'ng/mL' }]);
    const t2 = await saveTest(db, null, { date: '2026-06-01', lab: null, notes: null }, [{ marker_id: fer.id, value: 55, unit: 'ng/mL' }, { marker_id: dvit.id, value: 75, unit: 'nmol/L' }]);
    const c = compareTests(await listMarkers(db), await listResults(db), t1, t2);
    expect(c.map((x) => [x.delta, x.unitMismatch])).toEqual([[15, false], [null, true]]);
  });
});

describe('yedek', () => {
  async function filled() {
    const db = await openTestDb();
    const custom = await createCustomExercise(db, { name: 'Özel', kind: 'strength', muscle: null, equipment: null, atHome: true, atGym: true });
    const pid = await createProgram(db, 'P', 'custom');
    const [d] = await listDays(db, pid);
    await addBlock(db, d.id, custom);
    await addBlock(db, d.id, BENCH);
    const w = await startWorkout(db, d.id);
    const [i] = await getItems(db, w);
    await updateSet(db, i.sets[0].id, { reps: 10, done: 1 });
    await finishWorkout(db, w, '');
    await setFavorite(db, BENCH, true);
    const sid = await saveSupplement(db, null, supp('ZMA', ['Çinko']));
    await setTaken(db, sid, 'bedtime', '2026-01-01', true);
    await saveTarget(db, target('2026-01-10', 2000));
    await saveTest(db, null, { date: '2026-01-01', lab: 'X', notes: null }, [{ marker_id: 1, value: 40, unit: 'ng/mL' }]);
    const r = await getSetting(db, 'reminders');
    await setSetting(db, 'reminders', { ...r, bedtime: { enabled: true, time: '22:15' } });
    return db;
  }
  it('yeni cihaza kayıpsız taşınır ve eski veriyi değiştirir', async () => {
    const backup = await createBackup(await filled());
    expect(backup.tables.exercise).toHaveLength(2); // tüm kütüphane değil
    const fresh = await openTestDb();
    await createProgram(fresh, 'Silinecek', 'split');
    await setFavorite(fresh, 'Plank', true);
    await restoreBackup(fresh, parseBackup(JSON.stringify(backup)));
    expect((await createBackup(fresh)).tables).toEqual(backup.tables);
    expect(await getSetting(fresh, 'library_bundle')).toBe(BUNDLE_VERSION);
  });
  it('kütüphane yüklenmeden de geri yüklenir', async () => {
    const backup = await createBackup(await filled());
    const empty = await openTestDb(false);
    await restoreBackup(empty, backup);
    await seedLibrary(empty, bundle, turkish);
    expect((await getExercise(empty, BENCH))?.isFavorite).toBe(true);
    expect((await createBackup(empty)).tables).toEqual(backup.tables);
  });
  it('bozuk veya yabancı dosya mevcut veriye dokunmaz', async () => {
    const db = await filled();
    const before = (await createBackup(db)).tables;
    expect(() => parseBackup('{')).toThrow('JSON');
    expect(() => parseBackup('{"a":1}')).toThrow('yedeği değil');
    expect(() => parseBackup(JSON.stringify({ app: 'antrenman-defteri', schema: 999, tables: {} }))).toThrow('yeni');
    const broken = structuredClone(await createBackup(db));
    broken.tables.program_block[0].day_id = 12345;
    await expect(restoreBackup(db, broken)).rejects.toThrow('dokunulmadı');
    const badJson = structuredClone(await createBackup(db));
    badJson.tables.exercise[0].primary_muscles = 'bozuk';
    await expect(restoreBackup(db, badJson)).rejects.toThrow('dokunulmadı');
    expect((await createBackup(db)).tables).toEqual(before);
  });
});
