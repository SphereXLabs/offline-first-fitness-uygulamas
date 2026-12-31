import { t } from '@/i18n';
import { today as todayOf, weekdayOf } from '@/domain/dates';
import { fold } from '@/domain/text';
import type { Phase, ProgramType } from '@/domain/labels';
import type { Database, Queryable } from '../database';
import { insertCustomExercise, titleSql } from './exercises';

export interface Program { id: number; name: string; type: ProgramType; is_active: number; day_count: number }
export interface ProgramDay { id: number; program_id: number; name: string; position: number; weekdays: string | null }
/** '0,2' → [0, 2] */
export const weekdayList = (s: string | null) => (s ? s.split(',').map(Number) : []);
export interface Block {
  id: number;
  day_id: number;
  exercise_id: string;
  title: string;
  at_home: number;
  at_gym: number;
  kind: 'strength' | 'cardio';
  phase: Phase;
  position: number;
  sets: number;
  rep_min: number | null;
  rep_max: number | null;
  target_rir: number | null;
  target_weight: number | null;
  rest_seconds: number;
  duration_min: number | null;
  pace: string | null;
  notes: string | null;
}

/** Isınma başta, bitiş sonda; her bölüm kendi içinde kullanıcının sırasıyla. */
export const PHASE_ORDER = "CASE phase WHEN 'warmup' THEN 0 WHEN 'main' THEN 1 ELSE 2 END, position, id";

const starterDays = (type: ProgramType) => (({
  full_body: [t('Full Body A'), t('Full Body B')],
  split: [t('İtiş'), t('Çekiş'), t('Bacak')],
  custom: [t('{0}. Gün', 1)],
}) satisfies Record<ProgramType, string[]>)[type];

export const listPrograms = (db: Queryable) =>
  db.all<Program>(
    `SELECT p.*, (SELECT COUNT(*) FROM program_day d WHERE d.program_id = p.id) AS day_count
     FROM program p ORDER BY is_active DESC, created_at DESC`,
  );

export const getProgram = (db: Queryable, id: number) =>
  db.get<Program>('SELECT p.*, 0 AS day_count FROM program p WHERE id = ?', [id]);

export const listDays = (db: Queryable, programId: number) =>
  db.all<ProgramDay>('SELECT * FROM program_day WHERE program_id = ? ORDER BY position, id', [programId]);

export const listBlocks = (db: Queryable, programId: number) =>
  db.all<Block>(
    `SELECT b.*, ${titleSql('e.')} AS title, e.at_home, e.at_gym
     FROM program_block b JOIN exercise e ON e.id = b.exercise_id JOIN program_day d ON d.id = b.day_id
     WHERE d.program_id = ? ORDER BY day_id, ${PHASE_ORDER.replace('position, id', 'b.position, b.id')}`,
    [programId],
  );

export const createProgram = (db: Database, name: string, type: ProgramType) =>
  db.tx(async (t) => {
    const hasActive = await t.get('SELECT 1 AS x FROM program WHERE is_active = 1');
    const { lastInsertRowId: id } = await t.run('INSERT INTO program (name, type, is_active, created_at) VALUES (?, ?, ?, ?)', [
      name, type, hasActive ? 0 : 1, Date.now(),
    ]);
    for (const [i, day] of starterDays(type).entries()) {
      await t.run('INSERT INTO program_day (program_id, name, position) VALUES (?, ?, ?)', [id, day, i]);
    }
    return id;
  });

export const renameProgram = (db: Queryable, id: number, name: string) => db.run('UPDATE program SET name = ? WHERE id = ?', [name, id]);

export const activateProgram = (db: Database, id: number) =>
  db.tx(async (t) => {
    await t.run('UPDATE program SET is_active = 0 WHERE is_active = 1');
    await t.run('UPDATE program SET is_active = 1 WHERE id = ?', [id]);
  });

export const deleteProgram = (db: Queryable, id: number) => db.run('DELETE FROM program WHERE id = ?', [id]);

export const addDay = (db: Queryable, programId: number, name: string) =>
  db.run(
    'INSERT INTO program_day (program_id, name, position) SELECT ?, ?, COALESCE(MAX(position), -1) + 1 FROM program_day WHERE program_id = ?',
    [programId, name, programId],
  );
export const renameDay = (db: Queryable, id: number, name: string) => db.run('UPDATE program_day SET name = ? WHERE id = ?', [name, id]);
export const setDayWeekdays = (db: Queryable, id: number, days: number[]) =>
  db.run('UPDATE program_day SET weekdays = ? WHERE id = ?', [days.length ? [...days].sort().join(',') : null, id]);
export const deleteDay = (db: Queryable, id: number) => db.run('DELETE FROM program_day WHERE id = ?', [id]);

export async function addBlock(db: Queryable, dayId: number, exerciseId: string, phase: Phase = 'main') {
  const e = await db.get<{ category: string }>('SELECT category FROM exercise WHERE id = ?', [exerciseId]);
  const cardio = e?.category === 'cardio';
  return db.run(
    `INSERT INTO program_block (day_id, exercise_id, kind, phase, position, sets, rep_min, rep_max, target_rir, rest_seconds, duration_min)
     SELECT ?, ?, ?, ?, COALESCE(MAX(position), -1) + 1, ?, ?, ?, ?, ?, ? FROM program_block WHERE day_id = ?`,
    [dayId, exerciseId, cardio ? 'cardio' : 'strength', phase, cardio ? 1 : 3, cardio ? null : 8, cardio ? null : 12, cardio ? null : 2, cardio ? 0 : 90, cardio ? 10 : null, dayId],
  );
}

export type BlockPatch = Pick<
  Block,
  'phase' | 'sets' | 'rep_min' | 'rep_max' | 'target_rir' | 'target_weight' | 'rest_seconds' | 'duration_min' | 'pace' | 'notes'
>;
export const updateBlock = (db: Queryable, id: number, p: BlockPatch) =>
  db.run(
    `UPDATE program_block SET phase = ?, sets = ?, rep_min = ?, rep_max = ?, target_rir = ?, target_weight = ?,
       rest_seconds = ?, duration_min = ?, pace = ?, notes = ? WHERE id = ?`,
    [p.phase, p.sets, p.rep_min, p.rep_max, p.target_rir, p.target_weight, p.rest_seconds, p.duration_min, p.pace, p.notes, id],
  );
export const deleteBlock = (db: Queryable, id: number) => db.run('DELETE FROM program_block WHERE id = ?', [id]);

/** Bloğu kendi bölümü içinde bir yukarı/aşağı taşır. */
export const moveBlock = (db: Database, id: number, direction: -1 | 1) =>
  db.tx(async (t) => {
    const b = await t.get<{ day_id: number; phase: string }>('SELECT day_id, phase FROM program_block WHERE id = ?', [id]);
    if (!b) return;
    const ids = (await t.all<{ id: number }>('SELECT id FROM program_block WHERE day_id = ? AND phase = ? ORDER BY position, id', [b.day_id, b.phase])).map((r) => r.id);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    for (const [i, x] of ids.entries()) await t.run('UPDATE program_block SET position = ? WHERE id = ?', [i, x]);
  });

export interface NextDay extends ProgramDay {
  program_name: string;
  block_count: number;
  /** Kaç gün sonra: 0 bugün, null = sırayla dönen program */
  inDays: number | null;
}
/**
 * Aktif programda sıradaki gün. Günlere hafta günü atanmışsa takvime göre (bugün yapıldıysa bir sonraki);
 * atanmamışsa son tamamlanan günün bir sonrası, başa sararak.
 */
export async function getNextDay(db: Queryable, today = todayOf()): Promise<NextDay | null> {
  const days = await db.all<Omit<NextDay, 'inDays'>>(
    `SELECT d.*, p.name AS program_name, (SELECT COUNT(*) FROM program_block b WHERE b.day_id = d.id) AS block_count
     FROM program_day d JOIN program p ON p.id = d.program_id WHERE p.is_active = 1 ORDER BY d.position, d.id`,
  );
  if (!days.length) return null;
  const ids = days.map((d) => d.id);
  const marks = ids.map(() => '?').join(',');
  const planned = days.filter((d) => d.weekdays);
  if (planned.length) {
    const doneToday = new Set((await db.all<{ id: number }>(`SELECT program_day_id AS id FROM workout WHERE finished_at IS NOT NULL AND date = ? AND program_day_id IN (${marks})`, [today, ...ids])).map((r) => r.id));
    for (let n = 0; n <= 7; n++) {
      const day = planned.find((d) => weekdayList(d.weekdays).includes((weekdayOf(today) + n) % 7) && !(n === 0 && doneToday.has(d.id)));
      if (day) return { ...day, inDays: n };
    }
  }
  const last = await db.get<{ program_day_id: number }>(
    `SELECT program_day_id FROM workout WHERE finished_at IS NOT NULL AND program_day_id IN (${marks}) ORDER BY started_at DESC LIMIT 1`,
    ids,
  );
  const index = last ? days.findIndex((d) => d.id === last.program_day_id) : -1;
  return { ...days[(index + 1) % days.length], inDays: null };
}

/** Bir günün hareketleri (ana ekrandaki günlük liste). */
export const listDayBlocks = (db: Queryable, dayId: number) =>
  db.all<Block>(
    `SELECT b.*, ${titleSql('e.')} AS title, e.at_home, e.at_gym FROM program_block b JOIN exercise e ON e.id = b.exercise_id
     WHERE b.day_id = ? ORDER BY ${PHASE_ORDER.replace('position, id', 'b.position, b.id')}`,
    [dayId],
  );

export interface ImportBlock extends BlockPatch { exerciseId: string | null; name: string; kind: 'strength' | 'cardio' }
export interface ImportDay { name: string; weekdays: number[]; blocks: ImportBlock[] }
/** Onaylanan listeyi tek işlemde program yapar ve etkinleştirir. Karşılığı seçilmeyen hareket özel hareket olarak eklenir. */
export const importProgram = (db: Database, name: string, days: ImportDay[], activate: boolean) =>
  db.tx(async (t) => {
    const hasActive = await t.get('SELECT 1 AS x FROM program WHERE is_active = 1');
    const active = activate || !hasActive;
    if (active) await t.run('UPDATE program SET is_active = 0 WHERE is_active = 1');
    const { lastInsertRowId: id } = await t.run("INSERT INTO program (name, type, is_active, created_at) VALUES (?, 'custom', ?, ?)", [name, Number(active), Date.now()]);
    const custom = new Map<string, string>();
    for (const [i, d] of days.entries()) {
      const { lastInsertRowId: dayId } = await t.run('INSERT INTO program_day (program_id, name, position, weekdays) VALUES (?, ?, ?, ?)', [id, d.name, i, d.weekdays.length ? [...d.weekdays].sort().join(',') : null]);
      for (const [j, b] of d.blocks.entries()) {
        let ex = b.exerciseId;
        if (!ex) {
          const key = fold(b.name);
          ex = custom.get(key) ?? (await insertCustomExercise(t, { name: b.name, kind: b.kind, muscle: null, equipment: null, atHome: true, atGym: true }));
          custom.set(key, ex);
        }
        await t.run(
          `INSERT INTO program_block (day_id, exercise_id, kind, phase, position, sets, rep_min, rep_max, target_rir, target_weight, rest_seconds, duration_min, pace, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [dayId, ex, b.kind, b.phase, j, b.sets, b.rep_min, b.rep_max, b.target_rir, b.target_weight, b.rest_seconds, b.duration_min, b.pace, b.notes],
        );
      }
    }
    return id;
  });
