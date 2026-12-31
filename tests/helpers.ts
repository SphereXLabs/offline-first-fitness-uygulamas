import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { Database, type RawDriver } from '@/db/database';
import { migrate } from '@/db/schema';
import { registerInstructions } from '@/db/repos/exercises';
import { EXTRA_LANGS } from '@/i18n';
import { seedLibrary } from '@/services/exerciseLibrary';

export const bundle = () => JSON.parse(readFileSync('assets/data/exercises.json', 'utf8'));

export const turkish = () => JSON.parse(readFileSync('assets/data/instructions.tr.json', 'utf8'));

registerInstructions(Object.fromEntries(EXTRA_LANGS.map((l) => [l, () => JSON.parse(readFileSync(`assets/data/instructions.${l}.json`, 'utf8'))])));

export async function openTestDb(seed = true) {
  const s = new DatabaseSync(':memory:');
  const raw: RawDriver = {
    execAsync: async (sql) => s.exec(sql),
    runAsync: async (sql, p) => {
      const r = s.prepare(sql).run(...p);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async (sql, p) => s.prepare(sql).all(...p).map((r) => ({ ...r })) as never,
    getFirstAsync: async (sql, p) => (s.prepare(sql).get(...p) ?? null) as never,
  };
  await migrate(raw);
  const db = new Database(raw);
  if (seed) await seedLibrary(db, bundle, turkish);
  return db;
}
