/** `npm run bench`: okuma doğruluğu + süreler. Eşikler aşılırsa hata koduyla çıkar. */
import { readFileSync } from 'node:fs';
import { getNextDay, importProgram } from '@/db/repos/programs';
import { getExercise, listExerciseNames, searchExercises } from '@/db/repos/exercises';
import { listMeals } from '@/db/repos/nutrition';
import { listWorkouts, previousSets } from '@/db/repos/workouts';
import { addDays, today } from '@/domain/dates';
import { classifyFood, loadLabels } from '@/domain/foodPhoto';
import { buildFoodIndex, parseFoods } from '@/domain/foods';
import { buildMatchIndex } from '@/domain/exerciseMatch';
import { parseLab } from '@/import/lab';
import { parseNutrition } from '@/import/nutrition';
import { parseWorkout } from '@/import/workout';
import { createBackup, parseBackup, restoreBackup } from '@/services/backup';
import { LABS } from './corpus/lab';
import { NUTRITION } from './corpus/nutrition';
import { WORKOUTS } from './corpus/workout';
import { openTestDb } from './helpers';
import { scoreFoods, scoreLabs, scoreNutrition, scorePhotos, scoreTilt, scoreWorkouts } from './score';

const out: string[] = [];
const failed: string[] = [];
const pct = (a: number, b = 1) => `%${((a / b) * 100).toFixed(1)}`;

/** Medyan ve p95 (ms); limit masaüstü içindir, telefon kabaca 5-10 kat yavaştır. */
async function time(name: string, limit: number, work: () => unknown, runs = 30) {
  await work();
  const ms: number[] = [];
  for (let i = 0; i < runs; i++) {
    const at = performance.now();
    await work();
    ms.push(performance.now() - at);
  }
  ms.sort((a, b) => a - b);
  const p95 = ms[Math.floor(runs * 0.95)];
  out.push(`${name.padEnd(46)} ${ms[runs >> 1].toFixed(1).padStart(8)} ms ${p95.toFixed(1).padStart(8)} ms   ${limit}`);
  if (p95 > limit) failed.push(`${name}: p95 ${p95.toFixed(1)} ms > ${limit} ms`);
}

export async function bench() {
  const [w, f, n, l, p, e] = [scoreWorkouts(), scoreFoods(), scoreNutrition(), scoreLabs(), scorePhotos(), scoreTilt()];
  out.push('DOĞRULUK (listeler elle yazılmış örneklerdir; fotoğraflar gerçek test fotoğraflarıdır)');
  const row = (name: string, x: number[]) => out.push(`${name.padEnd(46)} ${`${x[0]}/${x[1]}`.padStart(9)}  ${pct(x[0], x[1])}`);
  row('Antrenman: gün', w.days); row('Antrenman: hareket adı', w.names); row('Antrenman: set/tekrar', w.numbers);
  row('Besin satırı: besin', f.names); row('Besin satırı: gram', f.grams);
  row('Beslenme listesi: öğün', n.meals); row('Beslenme listesi: besin', n.foods); row('Beslenme listesi: hedef', n.targets);
  row('Kan tahlili: değer + birim', l.values); row('Kan tahlili: aralık', l.refs); row('Kan tahlili: tarih', l.dates);
  row('Eğik tablo fotoğrafı: satır (benzetim)', e.rows);
  for (const [k, v] of Object.entries(p)) out.push(`${`Fotoğraf (${k}, ${v.n}): ilk / ilk 3 / ilk 5`.padEnd(46)} ${pct(v.top1)} / ${pct(v.top3)} / ${pct(v.top5)}   kendiliğinden eklenen doğru: ${v.clearRight}/${v.clear}`);
  for (const [k, v] of Object.entries({ w, f, n, l, e })) if (v.errors.length) failed.push(`${k}: ${v.errors.length} okuma hatası`);

  out.push('', `${'SÜRE'.padEnd(46)}   medyan        p95        sınır (ms)`);
  await time('İlk açılış: kütüphane + Türkçe anlatım', 1500, () => openTestDb(), 5);
  const db = await openTestDb();
  // Üç yıllık kullanım: 468 antrenman, 11 bin set, 4 bin öğün
  await importProgram(db, 'Yük', parseWorkout(WORKOUTS[0].text, buildMatchIndex(await listExerciseNames(db)), String).days.map((d) => ({ name: d.name, weekdays: d.weekdays, blocks: d.items.map((x) => ({ exerciseId: x.exerciseId, name: x.raw, kind: x.kind, phase: x.phase, sets: x.sets, rep_min: x.repMin, rep_max: x.repMax, target_rir: null, target_weight: x.weight, rest_seconds: 90, duration_min: null, pace: null, notes: null })) })), true);
  const lifts = ['Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Squat', 'Barbell_Deadlift', 'Pullups', 'Barbell_Curl', 'Side_Lateral_Raise'];
  await db.tx(async (t) => {
    for (let i = 0; i < 468; i++) {
      const date = addDays(today(), -Math.round(i * 2.3) - 1);
      const at = Date.now() - i * 2.3 * 86400_000 - 86400_000;
      const { lastInsertRowId: id } = await t.run('INSERT INTO workout (name, date, started_at, finished_at) VALUES (?, ?, ?, ?)', ['A', date, at, at + 3600_000]);
      for (const [k, ex] of lifts.entries()) {
        const { lastInsertRowId: item } = await t.run("INSERT INTO workout_item (workout_id, exercise_id, kind, position) VALUES (?, ?, 'strength', ?)", [id, ex, k]);
        for (let s = 0; s < 4; s++) await t.run('INSERT INTO workout_set (item_id, position, weight, reps, done) VALUES (?, ?, 60, 8, 1)', [item, s]);
      }
    }
    for (let i = 0; i < 4000; i++) await t.run("INSERT INTO meal_log (date, time, name, kcal, protein, carbs, fat, items) VALUES (?, '12:00', 'Öğün', 600, 40, 60, 20, '[]')", [addDays(today(), -Math.floor(i / 4))]);
  });
  const day = today();
  await time('Ana ekran: sıradaki gün', 10, () => getNextDay(db, day));
  await time('Geçmiş antrenmanlar (3 yıllık veri)', 100, () => listWorkouts(db));
  await time('Bir hareketin önceki setleri', 20, () => previousSets(db, lifts[0]));
  await time('Günün öğünleri', 10, () => listMeals(db, day));
  await time('Hareket arama: "göğüs"', 30, () => searchExercises(db, { query: 'göğüs' }));
  await time('Hareket ayrıntısı', 5, () => getExercise(db, lifts[0]));
  const names = await listExerciseNames(db);
  await time('Eşleştirme dizini (897 hareket)', 150, () => buildMatchIndex(names));
  const [index, foods] = [buildMatchIndex(names), buildFoodIndex()];
  await time(`${WORKOUTS.length} antrenman listesini okuma`, 1500, () => WORKOUTS.forEach((x) => parseWorkout(x.text, index, String)), 10);
  await time(`${NUTRITION.length} beslenme listesini okuma`, 1500, () => NUTRITION.forEach((x) => parseNutrition(x.text, foods)), 10);
  await time(`${LABS.length} tahlil raporunu okuma`, 300, () => LABS.forEach((x) => parseLab(x.text)), 10);
  await time('Yazarken besin hesabı: "250 gr tavuk göğsü"', 30, () => parseFoods(foods, '250 gr tavuk göğsü'));
  const raw = JSON.parse(readFileSync('assets/data/food-labels.json', 'utf8'));
  await time('Yemek etiketlerini açma', 150, () => loadLabels(raw), 10);
  const labels = loadLabels(raw);
  const v = Array.from({ length: 5 }, (_, i) => Array.from({ length: 768 }, (_, k) => Math.sin(i + k)));
  await time('Fotoğraf vektörlerini eşleme (5 kırpım)', 100, () => classifyFood(labels, v));
  const text = JSON.stringify(await createBackup(db));
  out.push(`${'Yedek boyutu (3 yıllık veri)'.padEnd(46)} ${(text.length / 1e6).toFixed(1)} MB`);
  await time('Yedek alma', 800, async () => JSON.stringify(await createBackup(db)), 5);
  const target = await openTestDb();
  await time('Yedekten geri yükleme', 2500, () => restoreBackup(target, parseBackup(text)), 3);
  return { report: out.join('\n'), failed };
}
