import { t as tr } from '@/i18n';
import { today } from '@/domain/dates';
import type { Phase } from '@/domain/labels';
import type { Database, Queryable } from '../database';
import { titleSql } from './exercises';
import { PHASE_ORDER, type Block } from './programs';

export interface Workout {
  id: number;
  program_id: number | null;
  program_day_id: number | null;
  name: string;
  date: string;
  started_at: number;
  finished_at: number | null;
  notes: string | null;
}
export interface WorkoutSet {
  id: number;
  item_id: number;
  position: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  duration_min: number | null;
  distance_km: number | null;
  pace: string | null;
  done: number;
}
export interface WorkoutItem {
  id: number;
  workout_id: number;
  exercise_id: string;
  title: string;
  kind: 'strength' | 'cardio';
  phase: Phase;
  rep_min: number | null;
  rep_max: number | null;
  target_rir: number | null;
  rest_seconds: number;
  notes: string | null;
  sets: WorkoutSet[];
  /** Aynı hareketin tamamlanmış son antrenmandaki setleri */
  previous: WorkoutSet[];
}

/** Aynı hareketin son tamamlanan antrenmandaki yapılmış setleri. */
export const previousSets = (db: Queryable, exerciseId: string) =>
  db.all<WorkoutSet>(
    `SELECT s.* FROM workout_set s WHERE s.done = 1 AND s.item_id = (
       SELECT i.id FROM workout_item i JOIN workout w ON w.id = i.workout_id
       WHERE i.exercise_id = ? AND w.finished_at IS NOT NULL
         AND EXISTS (SELECT 1 FROM workout_set x WHERE x.item_id = i.id AND x.done = 1)
       ORDER BY w.started_at DESC, i.id DESC LIMIT 1)
     ORDER BY s.position, s.id`,
    [exerciseId],
  );

export const getActiveWorkout = (db: Queryable) => db.get<Workout>('SELECT * FROM workout WHERE finished_at IS NULL');
export const getWorkout = (db: Queryable, id: number) => db.get<Workout>('SELECT * FROM workout WHERE id = ?', [id]);

export async function getItems(db: Queryable, workoutId: number, withPrevious = false): Promise<WorkoutItem[]> {
  const items = await db.all<Omit<WorkoutItem, 'sets' | 'previous'>>(
    `SELECT i.*, ${titleSql('e.')} AS title FROM workout_item i JOIN exercise e ON e.id = i.exercise_id
     WHERE i.workout_id = ? ORDER BY ${PHASE_ORDER.replace('position, id', 'i.position, i.id')}`,
    [workoutId],
  );
  const sets = await db.all<WorkoutSet>(
    'SELECT s.* FROM workout_set s JOIN workout_item i ON i.id = s.item_id WHERE i.workout_id = ? ORDER BY s.position, s.id',
    [workoutId],
  );
  return Promise.all(
    items.map(async (i) => ({
      ...i,
      sets: sets.filter((s) => s.item_id === i.id),
      previous: withPrevious ? await previousSets(db, i.exercise_id) : [],
    })),
  );
}

type ItemSeed = Pick<Block, 'exercise_id' | 'kind' | 'phase' | 'sets' | 'rep_min' | 'rep_max' | 'target_rir' | 'target_weight' | 'rest_seconds' | 'duration_min' | 'pace' | 'notes'>;

async function insertItem(t: Queryable, workoutId: number, position: number, b: ItemSeed) {
  const prev = await previousSets(t, b.exercise_id);
  const { lastInsertRowId: itemId } = await t.run(
    `INSERT INTO workout_item (workout_id, exercise_id, kind, phase, position, rep_min, rep_max, target_rir, rest_seconds, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [workoutId, b.exercise_id, b.kind, b.phase, position, b.rep_min, b.rep_max, b.target_rir, b.rest_seconds, b.notes],
  );
  for (let n = 0; n < b.sets; n++) {
    // Ağırlık önceden dolu gelir: programdaki hedef > geçen antrenman. Tekrarı kullanıcı girer.
    const weight = b.kind === 'cardio' ? null : (b.target_weight ?? prev[n]?.weight ?? prev.at(-1)?.weight ?? null);
    await t.run('INSERT INTO workout_set (item_id, position, weight, duration_min, pace) VALUES (?, ?, ?, ?, ?)', [
      itemId, n, weight, b.duration_min, b.pace,
    ]);
  }
}

/** dayId null ise boş antrenman. Zaten süren antrenman varsa yenisini açmaz, onu döndürür. */
export const startWorkout = (db: Database, dayId: number | null) =>
  db.tx(async (t) => {
    const active = await t.get<{ id: number }>('SELECT id FROM workout WHERE finished_at IS NULL');
    if (active) return active.id;
    const day = dayId == null ? null : await t.get<{ name: string; program_id: number }>('SELECT name, program_id FROM program_day WHERE id = ?', [dayId]);
    const { lastInsertRowId: id } = await t.run(
      'INSERT INTO workout (program_id, program_day_id, name, date, started_at) VALUES (?, ?, ?, ?, ?)',
      [day?.program_id ?? null, day ? dayId : null, day?.name ?? tr('Serbest antrenman'), today(), Date.now()],
    );
    if (day) {
      const blocks = await t.all<Block>(`SELECT * FROM program_block WHERE day_id = ? ORDER BY ${PHASE_ORDER}`, [dayId]);
      for (const [i, b] of blocks.entries()) await insertItem(t, id, i, b);
    }
    return id;
  });

export const addWorkoutItem = (db: Database, workoutId: number, exerciseId: string) =>
  db.tx(async (t) => {
    const e = await t.get<{ category: string }>('SELECT category FROM exercise WHERE id = ?', [exerciseId]);
    const pos = await t.get<{ n: number }>('SELECT COALESCE(MAX(position), -1) + 1 AS n FROM workout_item WHERE workout_id = ?', [workoutId]);
    const cardio = e?.category === 'cardio';
    await insertItem(t, workoutId, pos?.n ?? 0, {
      exercise_id: exerciseId, kind: cardio ? 'cardio' : 'strength', phase: 'main', sets: cardio ? 1 : 3,
      rep_min: null, rep_max: null, target_rir: null, target_weight: null, rest_seconds: cardio ? 0 : 90,
      duration_min: cardio ? 10 : null, pace: null, notes: null,
    });
  });

export const removeItem = (db: Queryable, id: number) => db.run('DELETE FROM workout_item WHERE id = ?', [id]);
export const setItemNotes = (db: Queryable, id: number, notes: string) => db.run('UPDATE workout_item SET notes = ? WHERE id = ?', [notes || null, id]);
export const setItemRest = (db: Queryable, id: number, seconds: number) => db.run('UPDATE workout_item SET rest_seconds = ? WHERE id = ?', [seconds, id]);

export type SetPatch = Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'rir' | 'duration_min' | 'distance_km' | 'pace' | 'done'>>;
const SET_FIELDS = ['weight', 'reps', 'rir', 'duration_min', 'distance_km', 'pace', 'done'] as const;
export async function updateSet(db: Queryable, id: number, patch: SetPatch) {
  const fields = SET_FIELDS.filter((f) => f in patch);
  if (!fields.length) return;
  await db.run(`UPDATE workout_set SET ${fields.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`, [...fields.map((f) => patch[f] ?? null), id]);
}
/** Yeni set, son setin değerleriyle gelir. */
export const addSet = (db: Queryable, itemId: number) =>
  db.run(
    `INSERT INTO workout_set (item_id, position, weight, duration_min, pace)
     SELECT ?, COALESCE((SELECT MAX(position) FROM workout_set WHERE item_id = ?), -1) + 1, l.weight, l.duration_min, l.pace
     FROM (SELECT 1) LEFT JOIN (SELECT * FROM workout_set WHERE item_id = ? ORDER BY position DESC, id DESC LIMIT 1) l`,
    [itemId, itemId, itemId],
  );
export const removeSet = (db: Queryable, id: number) => db.run('DELETE FROM workout_set WHERE id = ?', [id]);

export const deleteWorkout = (db: Queryable, id: number) => db.run('DELETE FROM workout WHERE id = ?', [id]);

/** Yapılmayan setleri atar ve kapatır. Hiç yapılmış set yoksa kayıt bırakmaz, false döner. */
export const finishWorkout = (db: Database, id: number, notes: string) =>
  db.tx(async (t) => {
    await t.run('DELETE FROM workout_set WHERE done = 0 AND item_id IN (SELECT id FROM workout_item WHERE workout_id = ?)', [id]);
    await t.run('DELETE FROM workout_item WHERE workout_id = ? AND NOT EXISTS (SELECT 1 FROM workout_set s WHERE s.item_id = workout_item.id)', [id]);
    const left = await t.get('SELECT 1 AS x FROM workout_item WHERE workout_id = ?', [id]);
    if (!left) {
      await t.run('DELETE FROM workout WHERE id = ?', [id]);
      return false;
    }
    await t.run('UPDATE workout SET finished_at = ?, notes = ? WHERE id = ?', [Date.now(), notes || null, id]);
    return true;
  });

export interface WorkoutSummary extends Workout {
  set_count: number;
  volume: number;
  cardio_min: number;
}
export const listWorkouts = (db: Queryable, limit = 60) =>
  db.all<WorkoutSummary>(
    `SELECT w.*,
       COALESCE(SUM(i.kind = 'strength'), 0) AS set_count,
       COALESCE(SUM(CASE WHEN i.kind = 'strength' THEN COALESCE(s.weight, 0) * COALESCE(s.reps, 0) END), 0) AS volume,
       COALESCE(SUM(CASE WHEN i.kind = 'cardio' THEN s.duration_min END), 0) AS cardio_min
     FROM workout w LEFT JOIN workout_item i ON i.workout_id = w.id LEFT JOIN workout_set s ON s.item_id = i.id AND s.done = 1
     WHERE w.finished_at IS NOT NULL GROUP BY w.id ORDER BY w.started_at DESC LIMIT ?`,
    [limit],
  );

export const trainedDays = (db: Queryable, from: string, to: string) =>
  db.all<{ date: string }>('SELECT DISTINCT date FROM workout WHERE finished_at IS NOT NULL AND date BETWEEN ? AND ?', [from, to]);
