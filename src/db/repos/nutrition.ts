import type { FoodItem } from '@/domain/foods';
import type { Pattern } from '@/domain/labels';
import type { Database, Queryable } from '../database';

export interface Macros { kcal: number; protein: number; carbs: number; fat: number }
export interface MealTemplate extends Macros { id: number; name: string; items: string | null }
export interface MealLog extends Macros { id: number; template_id: number | null; date: string; time: string; name: string; items: string | null; plan_item_id: number | null }
/** JSON sütunu → besinler */
export const readItems = (s: string | null | undefined): FoodItem[] => (s ? (JSON.parse(s) as FoodItem[]) : []);
const packItems = (items: FoodItem[] | undefined) => (items?.length ? JSON.stringify(items.map(({ unsure, ...x }) => x)) : null);
export interface NutritionTarget {
  valid_from: string;
  pattern: Pattern;
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  window_start: string | null;
  window_end: string | null;
}

/** O gün geçerli hedef; hedef sonradan tanımlandıysa ilk hedef geçmişe de uygulanır. */
export const getTarget = (db: Queryable, day: string) =>
  db.get<NutritionTarget>(
    `SELECT * FROM nutrition_target ORDER BY valid_from <= ? DESC, CASE WHEN valid_from <= ? THEN valid_from END DESC, valid_from ASC LIMIT 1`,
    [day, day],
  );

export const saveTarget = (db: Queryable, t: NutritionTarget) =>
  db.run(
    `INSERT OR REPLACE INTO nutrition_target (valid_from, pattern, kcal, protein, carbs, fat, window_start, window_end) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [t.valid_from, t.pattern, t.kcal, t.protein, t.carbs, t.fat, t.window_start, t.window_end],
  );

export const listMeals = (db: Queryable, day: string) => db.all<MealLog>('SELECT * FROM meal_log WHERE date = ? ORDER BY time, id', [day]);
export const sumMeals = (meals: Macros[]): Macros =>
  meals.reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );

/** Sık kullanılan şablon önde. */
export const listTemplates = (db: Queryable) =>
  db.all<MealTemplate>(
    `SELECT t.* FROM meal_template t LEFT JOIN meal_log l ON l.template_id = t.id GROUP BY t.id ORDER BY COUNT(l.id) DESC, t.name`,
  );

export const logTemplate = (db: Queryable, templateId: number, date: string, time: string) =>
  db.run(
    `INSERT INTO meal_log (template_id, date, time, name, kcal, protein, carbs, fat, items)
     SELECT id, ?, ?, name, kcal, protein, carbs, fat, items FROM meal_template WHERE id = ?`,
    [date, time, templateId],
  );

export interface MealInput extends Macros { name: string; date: string; time: string; items?: FoodItem[]; planItemId?: number | null }
export const saveMeal = (db: Database, id: number | null, m: MealInput, asTemplate: boolean) =>
  db.tx(async (t) => {
    let templateId: number | null = null;
    if (asTemplate) {
      templateId = (await t.run('INSERT INTO meal_template (name, kcal, protein, carbs, fat, items) VALUES (?, ?, ?, ?, ?, ?)', [m.name, m.kcal, m.protein, m.carbs, m.fat, packItems(m.items)])).lastInsertRowId;
    }
    if (id == null) {
      await t.run('INSERT INTO meal_log (template_id, date, time, name, kcal, protein, carbs, fat, items, plan_item_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        templateId, m.date, m.time, m.name, m.kcal, m.protein, m.carbs, m.fat, packItems(m.items), m.planItemId ?? null,
      ]);
    } else {
      await t.run('UPDATE meal_log SET template_id = COALESCE(?, template_id), time = ?, name = ?, kcal = ?, protein = ?, carbs = ?, fat = ?, items = ? WHERE id = ?', [
        templateId, m.time, m.name, m.kcal, m.protein, m.carbs, m.fat, packItems(m.items), id,
      ]);
    }
  });
export const deleteMeal = (db: Queryable, id: number) => db.run('DELETE FROM meal_log WHERE id = ?', [id]);
export const updateTemplate = (db: Queryable, id: number, m: Macros & { name: string; items?: FoodItem[] }) =>
  db.run('UPDATE meal_template SET name = ?, kcal = ?, protein = ?, carbs = ?, fat = ?, items = ? WHERE id = ?', [m.name, m.kcal, m.protein, m.carbs, m.fat, packItems(m.items), id]);
export const deleteTemplate = (db: Queryable, id: number) => db.run('DELETE FROM meal_template WHERE id = ?', [id]);

// ── Kullanıcının besinleri ──────────────────────────────────────────────────
export interface CustomFood extends Macros { id: number; name: string; piece_g: number | null }
export const listFoods = (db: Queryable) => db.all<CustomFood>('SELECT * FROM food ORDER BY name');
export const addFood = (db: Queryable, f: Omit<CustomFood, 'id'>) =>
  db.run('INSERT INTO food (name, kcal, protein, carbs, fat, piece_g) VALUES (?, ?, ?, ?, ?, ?)', [f.name, f.kcal, f.protein, f.carbs, f.fat, f.piece_g]);
export const deleteFood = (db: Queryable, id: number) => db.run('DELETE FROM food WHERE id = ?', [id]);

// ── Beslenme listesi ────────────────────────────────────────────────────────
export interface PlanMeal extends Macros { id: number; plan_id: number; weekday: number | null; position: number; name: string; time: string | null; text: string; items: string }
export interface MealPlan { id: number; name: string; is_active: number; meal_count: number }
export const listPlans = (db: Queryable) =>
  db.all<MealPlan>('SELECT p.*, (SELECT COUNT(*) FROM meal_plan_item i WHERE i.plan_id = p.id) AS meal_count FROM meal_plan p ORDER BY is_active DESC, created_at DESC');
/** Etkin listenin o güne düşen öğünleri. */
export const planMealsFor = (db: Queryable, weekday: number) =>
  db.all<PlanMeal>(
    `SELECT i.* FROM meal_plan_item i JOIN meal_plan p ON p.id = i.plan_id
     WHERE p.is_active = 1 AND (i.weekday IS NULL OR i.weekday = ?) ORDER BY i.position`,
    [weekday],
  );
export const listPlanMeals = (db: Queryable, planId: number) => db.all<PlanMeal>('SELECT * FROM meal_plan_item WHERE plan_id = ? ORDER BY position', [planId]);
export interface ImportMeal extends Macros { name: string; time: string | null; weekday: number | null; text: string; items: FoodItem[] }
export const importPlan = (db: Database, name: string, meals: ImportMeal[], target: NutritionTarget | null) =>
  db.tx(async (t) => {
    await t.run('UPDATE meal_plan SET is_active = 0 WHERE is_active = 1');
    const { lastInsertRowId: id } = await t.run('INSERT INTO meal_plan (name, is_active, created_at) VALUES (?, 1, ?)', [name, Date.now()]);
    for (const [i, m] of meals.entries()) {
      await t.run('INSERT INTO meal_plan_item (plan_id, weekday, position, name, time, text, items, kcal, protein, carbs, fat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
        id, m.weekday, i, m.name, m.time, m.text, packItems(m.items) ?? '[]', m.kcal, m.protein, m.carbs, m.fat,
      ]);
    }
    if (target) await saveTarget(t, target);
    return id;
  });
export const activatePlan = (db: Database, id: number, on: boolean) =>
  db.tx(async (t) => {
    await t.run('UPDATE meal_plan SET is_active = 0 WHERE is_active = 1');
    if (on) await t.run('UPDATE meal_plan SET is_active = 1 WHERE id = ?', [id]);
  });
export const deletePlan = (db: Queryable, id: number) => db.run('DELETE FROM meal_plan WHERE id = ?', [id]);
