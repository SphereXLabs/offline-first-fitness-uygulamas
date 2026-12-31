import { t } from '@/i18n';
import type { Intake, Timing } from '@/domain/labels';
import { TIMINGS } from '@/domain/labels';
import { fold } from '@/domain/text';
import type { Database, Queryable } from '../database';

export interface Supplement {
  id: number;
  name: string;
  dose: string | null;
  intake: Intake;
  note: string | null;
  is_active: number;
  timings: Timing[];
  ingredients: string[];
}
export type SupplementInput = Omit<Supplement, 'id'>;

export async function listSupplements(db: Queryable): Promise<Supplement[]> {
  const [rows, timings, ingredients] = await Promise.all([
    db.all<Omit<Supplement, 'timings' | 'ingredients'>>('SELECT * FROM supplement ORDER BY is_active DESC, name'),
    db.all<{ supplement_id: number; timing: Timing }>('SELECT * FROM supplement_timing'),
    db.all<{ supplement_id: number; ingredient: string }>('SELECT * FROM supplement_ingredient ORDER BY rowid'),
  ]);
  return rows.map((r) => ({
    ...r,
    timings: TIMINGS.map((t) => t.value).filter((v) => timings.some((t) => t.supplement_id === r.id && t.timing === v)),
    ingredients: ingredients.filter((i) => i.supplement_id === r.id).map((i) => i.ingredient),
  }));
}

export const saveSupplement = (db: Database, id: number | null, s: SupplementInput) =>
  db.tx(async (t) => {
    const values = [s.name, s.dose, s.intake, s.note, s.is_active];
    let sid = id;
    if (sid == null) {
      sid = (await t.run('INSERT INTO supplement (name, dose, intake, note, is_active) VALUES (?, ?, ?, ?, ?)', values)).lastInsertRowId;
    } else {
      await t.run('UPDATE supplement SET name = ?, dose = ?, intake = ?, note = ?, is_active = ? WHERE id = ?', [...values, sid]);
      await t.run('DELETE FROM supplement_timing WHERE supplement_id = ?', [sid]);
      await t.run('DELETE FROM supplement_ingredient WHERE supplement_id = ?', [sid]);
    }
    for (const x of s.timings) await t.run('INSERT INTO supplement_timing VALUES (?, ?)', [sid, x]);
    const seen = new Set<string>();
    for (const x of s.ingredients) {
      if (!fold(x) || seen.has(fold(x))) continue;
      seen.add(fold(x));
      await t.run('INSERT INTO supplement_ingredient VALUES (?, ?)', [sid, x.trim()]);
    }
    return sid;
  });
export const deleteSupplement = (db: Queryable, id: number) => db.run('DELETE FROM supplement WHERE id = ?', [id]);

export const listTaken = async (db: Queryable, date: string) =>
  new Set((await db.all<{ k: string }>("SELECT supplement_id || ':' || timing AS k FROM supplement_log WHERE date = ?", [date])).map((r) => r.k));
export const setTaken = (db: Queryable, id: number, timing: Timing, date: string, taken: boolean) =>
  taken
    ? db.run('INSERT OR IGNORE INTO supplement_log VALUES (?, ?, ?, ?)', [id, timing, date, Date.now()])
    : db.run('DELETE FROM supplement_log WHERE supplement_id = ? AND timing = ? AND date = ?', [id, timing, date]);

// ── Örtüşen içerik uyarısı ────────────────────────────────────────────────
export interface Overlap { ingredient: string; label: string; supplements: string[]; text: string; isCustom: boolean; isHidden: boolean }
export interface OverlapNote { ingredient: string; text: string | null; is_hidden: number }

/** Birden fazla aktif üründe geçen içerikler. Yalnızca hatırlatır; doz veya kullanım önerisi vermez. */
export function findOverlaps(supplements: Supplement[], notes: OverlapNote[]): Overlap[] {
  const byKey = new Map<string, { label: string; names: string[] }>();
  for (const s of supplements) {
    if (!s.is_active) continue;
    for (const i of s.ingredients) {
      const entry = byKey.get(fold(i)) ?? { label: i, names: [] };
      entry.names.push(s.name);
      byKey.set(fold(i), entry);
    }
  }
  return [...byKey]
    .filter(([, v]) => v.names.length > 1)
    .map(([ingredient, v]) => {
      const note = notes.find((n) => n.ingredient === ingredient);
      return {
        ingredient,
        label: v.label,
        supplements: v.names,
        text: note?.text || t('{0} aynı gün birden fazla üründe var: {1}. Etiketlerdeki miktarlara göz atmak isteyebilirsin.', v.label, v.names.join(', ')),
        isCustom: !!note?.text,
        isHidden: !!note?.is_hidden,
      };
    });
}
export const listOverlapNotes = (db: Queryable) => db.all<OverlapNote>('SELECT * FROM overlap_note');
export const saveOverlapNote = (db: Queryable, ingredient: string, text: string | null, hidden: boolean) =>
  db.run('INSERT OR REPLACE INTO overlap_note (ingredient, text, is_hidden) VALUES (?, ?, ?)', [ingredient, text, Number(hidden)]);
