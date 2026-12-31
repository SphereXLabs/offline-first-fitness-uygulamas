import type { BodyMetric } from '@/domain/labels';
import { BODY_METRICS } from '@/domain/labels';
import type { Database, Queryable } from '../database';

export type BodyEntry = { date: string; notes: string | null } & Record<BodyMetric, number | null>;
const KEYS = BODY_METRICS.map((m) => m.key);

export const listBody = (db: Queryable) => db.all<BodyEntry>('SELECT * FROM body_entry ORDER BY date DESC');
export const latestWeight = (db: Queryable) =>
  db.all<{ date: string; weight: number }>('SELECT date, weight FROM body_entry WHERE weight IS NOT NULL ORDER BY date DESC LIMIT 2');

/** Tarih başına tek kayıt; tarih değiştirilirse eski satır taşınır. */
export const saveBody = (db: Database, e: BodyEntry, originalDate: string | null) =>
  db.tx(async (t) => {
    if (originalDate && originalDate !== e.date) await t.run('DELETE FROM body_entry WHERE date = ?', [originalDate]);
    await t.run(`INSERT OR REPLACE INTO body_entry (date, notes, ${KEYS.join(', ')}) VALUES (?, ?, ${KEYS.map(() => '?').join(', ')})`, [
      e.date, e.notes, ...KEYS.map((k) => e[k]),
    ]);
  });
export const deleteBody = (db: Queryable, date: string) => db.run('DELETE FROM body_entry WHERE date = ?', [date]);

export interface LabMarker { id: number; name: string; unit: string }
export interface LabTest { id: number; date: string; lab: string | null; notes: string | null }
export interface LabResult { test_id: number; marker_id: number; value: number; unit: string; ref?: string | null }

export const listMarkers = (db: Queryable) => db.all<LabMarker>('SELECT * FROM lab_marker ORDER BY position, id');
export const listTests = (db: Queryable) => db.all<LabTest>('SELECT * FROM lab_test ORDER BY date DESC, id DESC');
export const listResults = (db: Queryable) => db.all<LabResult>('SELECT * FROM lab_result');
export const addMarker = (db: Queryable, name: string, unit: string) =>
  db.run('INSERT INTO lab_marker (name, unit, position) SELECT ?, ?, COALESCE(MAX(position), 0) + 1 FROM lab_marker', [name, unit]);

export const saveTest = (db: Database, id: number | null, test: Omit<LabTest, 'id'>, results: Omit<LabResult, 'test_id'>[]) =>
  db.tx(async (t) => {
    let tid = id;
    if (tid == null) {
      tid = (await t.run('INSERT INTO lab_test (date, lab, notes) VALUES (?, ?, ?)', [test.date, test.lab, test.notes])).lastInsertRowId;
    } else {
      await t.run('UPDATE lab_test SET date = ?, lab = ?, notes = ? WHERE id = ?', [test.date, test.lab, test.notes, tid]);
      await t.run('DELETE FROM lab_result WHERE test_id = ?', [tid]);
    }
    for (const r of results) await t.run('INSERT INTO lab_result (test_id, marker_id, value, unit, ref) VALUES (?, ?, ?, ?, ?)', [tid, r.marker_id, r.value, r.unit, r.ref ?? null]);
    return tid;
  });
/** Onaylanan raporu kaydeder; listede olmayan değer türlerini ekler. */
export const importTest = (db: Database, test: Omit<LabTest, 'id'>, rows: { name: string; value: number; unit: string; ref: string | null }[]) =>
  db.tx(async (t) => {
    const { lastInsertRowId: tid } = await t.run('INSERT INTO lab_test (date, lab, notes) VALUES (?, ?, ?)', [test.date, test.lab, test.notes]);
    for (const r of rows) {
      await t.run('INSERT OR IGNORE INTO lab_marker (name, unit, position) SELECT ?, ?, COALESCE(MAX(position), 0) + 1 FROM lab_marker', [r.name, r.unit]);
      await t.run('INSERT OR REPLACE INTO lab_result (test_id, marker_id, value, unit, ref) SELECT ?, id, ?, ?, ? FROM lab_marker WHERE name = ?', [tid, r.value, r.unit, r.ref, r.name]);
    }
    return tid;
  });
export const deleteTest = (db: Queryable, id: number) => db.run('DELETE FROM lab_test WHERE id = ?', [id]);

export interface Comparison { marker: LabMarker; older: LabResult | null; newer: LabResult | null; delta: number | null; unitMismatch: boolean }
/** İki testi yan yana koyar. Farkı yalnızca birimler aynıysa hesaplar; "iyi/kötü" yorumu yapmaz. */
export function compareTests(markers: LabMarker[], results: LabResult[], olderId: number, newerId: number): Comparison[] {
  const find = (test: number, marker: number) => results.find((r) => r.test_id === test && r.marker_id === marker) ?? null;
  return markers
    .map((marker) => {
      const older = find(olderId, marker.id);
      const newer = find(newerId, marker.id);
      const unitMismatch = !!older && !!newer && older.unit !== newer.unit;
      return { marker, older, newer, unitMismatch, delta: older && newer && !unitMismatch ? newer.value - older.value : null };
    })
    .filter((c) => c.older || c.newer);
}
