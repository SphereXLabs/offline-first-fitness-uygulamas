import type { Database } from '@/db/database';
import { importPlan, saveMeal, saveTarget } from '@/db/repos/nutrition';
import { importProgram, type ImportBlock } from '@/db/repos/programs';
import { importTest, saveBody, type BodyEntry } from '@/db/repos/progress';
import { setSetting } from '@/db/repos/settings';
import { saveSupplement, setTaken } from '@/db/repos/supplements';
import { addDays, fromDay, weekdayOf } from '@/domain/dates';
import { buildFoodIndex, parseFoods, sumItems } from '@/domain/foods';
import { BODY_METRICS } from '@/domain/labels';
import { byLang, t } from '@/i18n';

/** Örnek kip: uygulamayı dolu görmek için uydurma beş hafta. Ayrı veritabanına yazılır, gerçek kayıtlara karışmaz. */
const block = (exerciseId: string, sets: number, a: number, b: number, kg: number | null): ImportBlock => ({
  exerciseId, name: exerciseId, kind: 'strength', phase: 'main', sets, rep_min: a, rep_max: b, target_rir: 2, target_weight: kg, rest_seconds: 120, duration_min: null, pace: null, notes: null,
});
const cardio = (exerciseId: string, minutes: number): ImportBlock => ({ ...block(exerciseId, 1, 0, 0, null), kind: 'cardio', phase: 'warmup', rep_min: null, rep_max: null, target_rir: null, rest_seconds: 0, duration_min: minutes });

export async function fillDemo(db: Database, today: string) {
  const w = weekdayOf(today);
  // Bugün mutlaka bir antrenman günü olsun ki ana ekran dolu görünsün
  const days = [
    { name: t('Göğüs + Triceps'), weekdays: [w], blocks: [cardio('Walking_Treadmill', 10), block('Barbell_Bench_Press_-_Medium_Grip', 4, 6, 8, 70), block('Incline_Dumbbell_Press', 3, 8, 10, 24), block('Triceps_Pushdown', 3, 10, 12, 25)] },
    { name: t('Sırt + Biceps'), weekdays: [(w + 2) % 7], blocks: [block('Bent_Over_Barbell_Row', 4, 6, 8, 60), block('Pullups', 3, 6, 8, null), block('Barbell_Curl', 3, 10, 12, 27.5)] },
    { name: t('Bacak + Omuz'), weekdays: [(w + 4) % 7], blocks: [block('Barbell_Squat', 4, 6, 8, 90), block('Romanian_Deadlift', 3, 8, 10, 80), block('Side_Lateral_Raise', 3, 12, 15, 8)] },
  ];
  await importProgram(db, t('Örnek program'), days, true);
  const dayIds = (await db.all<{ id: number }>('SELECT id FROM program_day ORDER BY position')).map((d) => d.id);

  await db.tx(async (x) => {
    for (let back = 35; back >= 1; back--) {
      const date = addDays(today, -back);
      const i = days.findIndex((d) => d.weekdays[0] === weekdayOf(date));
      if (i < 0 || back === 17) continue; // bir gün kaçırılmış: gerçekçi olsun
      const at = fromDay(date).getTime() + 18.5 * 3600_000;
      const week = Math.floor((35 - back) / 7);
      const { lastInsertRowId: wid } = await x.run('INSERT INTO workout (program_day_id, name, date, started_at, finished_at) VALUES (?, ?, ?, ?, ?)', [dayIds[i], days[i].name, date, at, at + (52 + (back % 9)) * 60_000]);
      for (const [p, b] of days[i].blocks.entries()) {
        const { lastInsertRowId: item } = await x.run('INSERT INTO workout_item (workout_id, exercise_id, kind, position, rep_min, rep_max, target_rir, rest_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [wid, b.exerciseId!, b.kind, p, b.rep_min, b.rep_max, b.target_rir, b.rest_seconds]);
        for (let n = 0; n < b.sets; n++) {
          const kg = b.target_weight == null ? null : b.target_weight - (4 - week) * 2.5 * (b.target_weight > 40 ? 1 : 0.4);
          await x.run('INSERT INTO workout_set (item_id, position, weight, reps, rir, duration_min, done) VALUES (?, ?, ?, ?, ?, ?, 1)', [item, n, b.kind === 'cardio' ? null : kg, b.kind === 'cardio' ? null : b.rep_max! - (n > 1 ? 1 : 0), b.kind === 'cardio' ? null : Math.max(1, 3 - n), b.duration_min]);
        }
      }
    }
  });

  await saveTarget(db, { valid_from: addDays(today, -35), pattern: 'regular', kcal: 2400, protein: 160, carbs: 260, fat: 75, window_start: null, window_end: null });
  const index = buildFoodIndex();
  const meal = (text: string) => { const items = parseFoods(index, text); return { items, ...sumItems(items) }; };
  const menu = [
    { name: t('Kahvaltı'), time: '08:30', text: byLang({ tr: '3 yumurta, 2 dilim tam buğday ekmeği, 30 g beyaz peynir', en: '3 eggs, 2 slices whole wheat bread, 40 g oats', de: "3 Eier, 2 Scheiben Vollkornbrot, 40 g Haferflocken", fr: "3 œufs, 2 tranches de pain complet, 40 g de flocons d'avoine", es: "3 huevos, 2 rebanadas de pan integral, 40 g de avena", it: "3 uova, 2 fette di pane integrale, 40 g di fiocchi d'avena", pt: "3 ovos, 2 fatias de pão integral, 40 g de aveia" }) },
    { name: t('Öğle'), time: '13:00', text: byLang({ tr: '250 g tavuk göğsü, 200 g pirinç pilavı, mevsim salata', en: '250 g chicken breast, 200 g rice, green salad', de: "250 g Hähnchenbrust, 200 g Reis, gemischter Salat", fr: "250 g de blanc de poulet, 200 g de riz, salade composée", es: "250 g de pechuga de pollo, 200 g de arroz, ensalada mixta", it: "250 g di petto di pollo, 200 g di riso, insalata condita", pt: "250 g de peito de frango, 200 g de arroz, salada mista" }) },
    { name: t('Ara öğün'), time: '16:30', text: byLang({ tr: '1 muz, 30 g badem', en: '1 banana, 30 g almonds', de: "1 Banane, 30 g Mandeln", fr: "1 banane, 30 g d'amandes", es: "1 plátano, 30 g de almendras", it: "1 banana, 30 g di mandorle", pt: "1 banana, 30 g de amêndoas" }) },
    { name: t('Akşam'), time: '20:00', text: byLang({ tr: '200 g somon, 200 g haşlanmış patates, 1 kase yoğurt', en: '200 g salmon, 200 g potatoes, 1 bowl yogurt', de: "200 g Lachs, 200 g Kartoffeln, 1 Schale Joghurt", fr: "200 g de saumon, 200 g de pommes de terre, 1 bol de yaourt", es: "200 g de salmón, 200 g de patatas, 1 bol de yogur", it: "200 g di salmone, 200 g di patate, 1 ciotola di yogurt", pt: "200 g de salmão, 200 g de batata, 1 tigela de iogurte" }) },
  ];
  await importPlan(db, t('Örnek beslenme listesi'), menu.map((m) => ({ ...m, weekday: null, ...meal(m.text) })), null);
  const planIds = (await db.all<{ id: number }>('SELECT id FROM meal_plan_item ORDER BY position')).map((r) => r.id);
  for (let back = 3; back >= 0; back--) {
    for (const [i, m] of menu.slice(0, back ? 4 : 2).entries()) await saveMeal(db, null, { name: m.name, date: addDays(today, -back), time: m.time, planItemId: planIds[i], ...meal(m.text) }, false);
  }

  const creatine = await saveSupplement(db, null, { name: t('Kreatin'), dose: '5 g', intake: 'any', note: null, is_active: 1, timings: ['post_workout'], ingredients: [t('Kreatin')] });
  const omega = await saveSupplement(db, null, { name: 'Omega 3', dose: t('1 kapsül'), intake: 'with_food', note: null, is_active: 1, timings: ['main_meal'], ingredients: ['Omega 3'] });
  await setTaken(db, omega, 'main_meal', today, true);
  await setTaken(db, creatine, 'post_workout', addDays(today, -1), true);

  const empty = { notes: null, ...Object.fromEntries(BODY_METRICS.map((m) => [m.key, null])) } as Omit<BodyEntry, 'date'>;
  for (const [i, kg] of [82.4, 82.1, 81.9, 81.3, 81.4, 80.8, 80.5].entries()) await saveBody(db, { ...empty, date: addDays(today, -35 + i * 5 + (i === 6 ? 4 : 0)), weight: kg, ...(i % 3 === 0 ? { waist: 90 - i * 0.5 } : {}) }, null);

  const lab = (d: number, vit: number, ferritin: number, b12: number) => importTest(db, { date: addDays(today, -d), lab: t('Örnek laboratuvar'), notes: null }, [
    { name: 'D Vitamini (25-OH)', value: vit, unit: 'ng/mL', ref: '30 - 100' }, { name: 'Ferritin', value: ferritin, unit: 'ng/mL', ref: '30 - 400' }, { name: 'B12', value: b12, unit: 'pg/mL', ref: '197 - 771' },
  ]);
  await lab(120, 19.5, 42, 310);
  await lab(12, 34.2, 55, 365);
  await setSetting(db, 'welcomed', true);
  await setSetting(db, 'steps_hidden', true);
  await setSetting(db, 'library_synced_at', Date.now()); // örnek kipte ağa çıkma
}
