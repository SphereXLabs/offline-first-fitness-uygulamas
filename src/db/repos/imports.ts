import type { Queryable } from '../database';

/** İçe aktarılan belgelerin okunan metni. Yalnızca cihazda durur; JSON yedeğine girer. */
export type ImportKind = 'workout' | 'nutrition' | 'lab';
export interface ImportDoc { id: number; kind: ImportKind; title: string; text: string; created_at: number }
export const listDocs = (db: Queryable) => db.all<ImportDoc>('SELECT * FROM import_doc ORDER BY created_at DESC');
export const saveDoc = (db: Queryable, kind: ImportKind, title: string, text: string) =>
  db.run('INSERT INTO import_doc (kind, title, text, created_at) VALUES (?, ?, ?, ?)', [kind, title, text, Date.now()]);
export const deleteDoc = (db: Queryable, id: number) => db.run('DELETE FROM import_doc WHERE id = ?', [id]);
