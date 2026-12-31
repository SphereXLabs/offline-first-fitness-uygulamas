import { t as tr } from '@/i18n';
import type { Database, Queryable, SqlValue } from '@/db/database';
import { SCHEMA_VERSION } from '@/db/schema';
import { DEVICE_KEYS, isReminders } from '@/db/repos/settings';
import { isFoodItem } from '@/domain/foods';
import { normalizeMuscleWikiUrl } from '@/domain/muscleWikiUrl';

/** Ebeveyn tablolar önce: geri yüklemede bu sırayla eklenir, tersten silinir. */
export const USER_TABLES = [
  'exercise', 'program', 'program_day', 'program_block', 'workout', 'workout_item', 'workout_set',
  'nutrition_target', 'food', 'meal_plan', 'meal_plan_item', 'meal_template', 'meal_log',
  'supplement', 'supplement_timing', 'supplement_ingredient', 'supplement_log', 'overlap_note',
  'body_entry', 'lab_marker', 'lab_test', 'lab_result', 'import_doc', 'setting',
] as const;
type Table = (typeof USER_TABLES)[number];
type Row = Record<string, SqlValue>;

export interface Backup {
  app: 'antrenman-defteri';
  schema: number;
  exportedAt: string;
  tables: Record<Table, Row[]>;
}

const deviceKeys = DEVICE_KEYS.map((k) => `'${k}'`).join(',');
/** Kütüphanenin tamamı değil; kullanıcının dokunduğu veya kullandığı hareketler yedeklenir. */
const FILTERS: Partial<Record<Table, string>> = {
  exercise: `WHERE source = 'custom' OR tags_customized = 1 OR is_favorite = 1 OR external_url IS NOT NULL
    OR id IN (SELECT exercise_id FROM program_block) OR id IN (SELECT exercise_id FROM workout_item)`,
  setting: `WHERE key NOT IN (${deviceKeys})`,
};

export const createBackup = (db: Database): Promise<Backup> =>
  db.tx(async (t) => {
    const tables = {} as Backup['tables'];
    for (const name of USER_TABLES) tables[name] = await t.all<Row>(`SELECT * FROM ${name} ${FILTERS[name] ?? ''}`);
    return { app: 'antrenman-defteri', schema: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables };
  });

export class BackupError extends Error {}

export function parseBackup(text: string): Backup {
  let data: Partial<Backup> | null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError(tr('Dosya geçerli bir JSON değil.'));
  }
  if (data?.app !== 'antrenman-defteri' || !Number.isInteger(data.schema) || !data.tables || typeof data.tables !== 'object') {
    throw new BackupError(tr('Bu dosya bir Antrenman Defteri yedeği değil.'));
  }
  if (data.schema! > SCHEMA_VERSION) throw new BackupError(tr('Yedek daha yeni bir uygulama sürümünden. Önce uygulamayı güncelle.'));
  for (const name of USER_TABLES) {
    const rows = data.tables[name] ?? [];
    const ok = Array.isArray(rows) && rows.every((r) => r && typeof r === 'object' && Object.values(r).every((v) => v === null || typeof v === 'string' || typeof v === 'number'));
    if (!ok) throw new BackupError(tr('Yedekteki "{0}" bölümü bozuk.', name));
    data.tables[name] = rows;
  }
  if (typeof data.exportedAt !== 'string' || Number.isNaN(Date.parse(data.exportedAt))) throw new BackupError(tr('Bu dosya bir Antrenman Defteri yedeği değil.'));
  return data as Backup;
}

/** Dosya kurcalanmış olabilir: yalnızca MuscleWiki linki açılır, kütüphane hareketi "kendi hareketin" gibi gösterilemez. */
const cleanExercise = (r: Row): Row => ({
  ...r,
  source: String(r.id).startsWith('custom:') ? 'custom' : 'library',
  ...('external_url' in r ? { external_url: typeof r.external_url === 'string' ? normalizeMuscleWikiUrl(r.external_url) : null } : {}),
});
const strings = (json: string) => { const v: unknown = JSON.parse(json); return Array.isArray(v) && v.every((x) => typeof x === 'string'); };

async function insertRows(t: Queryable, table: Table, rows: Row[]) {
  // Kolon adları dosyadan değil şemadan gelir: bilinmeyen alanlar yok sayılır, eksikler varsayılanını alır.
  const info = await t.all<{ name: string; type: string }>(`PRAGMA table_info(${table})`);
  for (const source of rows) {
    const row = table === 'exercise' ? cleanExercise(source) : source;
    const cols = info.map((c) => c.name).filter((c) => Object.hasOwn(row, c));
    // SQLite sayı sütununa metin yazılmasına izin verir; ekranlar ise sayı bekler
    const typed = info.every((c) => row[c.name] == null || (c.type === 'TEXT' ? typeof row[c.name] === 'string' : Number.isFinite(row[c.name])));
    const dated = ['date', 'valid_from'].every((c) => !(c in row) || /^\d{4}-\d{2}-\d{2}$/.test(String(row[c])));
    if (!cols.length || !typed || !dated) throw new BackupError(tr('Yedekteki "{0}" bölümü bozuk.', table));
    // Hareketlerde yedekte olmayan sütunlar (ör. eski sürümde bulunmayan Türkçe anlatım) korunur
    const [verb, tail] = table === 'exercise' && 'id' in row ? ['INSERT', ` ON CONFLICT(id) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`).join(',')}`] : ['INSERT OR REPLACE', ''];
    await t.run(`${verb} INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})${tail}`, cols.map((c) => row[c]));
  }
}

/** Mevcut kullanıcı verisinin YERİNE geçer. Tek transaction: hata olursa hiçbir şey değişmez. */
export async function restoreBackup(db: Database, backup: Backup) {
  try {
    await db.tx(async (t) => {
      for (const name of [...USER_TABLES].reverse()) {
        if (name === 'exercise') {
          await t.run("DELETE FROM exercise WHERE source = 'custom'");
          await t.run('UPDATE exercise SET is_favorite = 0, tags_customized = 0, external_url = NULL');
        } else {
          await t.run(`DELETE FROM ${name} ${FILTERS[name] ?? ''}`);
        }
      }
      for (const name of USER_TABLES) {
        const rows = backup.tables[name].filter((r) => name !== 'setting' || !(DEVICE_KEYS as string[]).includes(String(r.key)));
        await insertRows(t, name, rows);
      }
      // Bir JSON alanı bozuksa ekranlar açılışta çöker; kaydetmeden önce yakala.
      for (const r of await t.all<{ a: string; b: string; c: string }>('SELECT primary_muscles a, secondary_muscles b, instructions c FROM exercise')) {
        if (![r.a, r.b, r.c].every(strings)) throw new Error('exercise');
      }
      for (const r of await t.all<{ key: string; value: string }>('SELECT key, value FROM setting')) {
        const v: unknown = JSON.parse(r.value);
        if (r.key === 'reminders' && !isReminders(v)) throw new Error('setting');
      }
      for (const r of await t.all<{ items: string }>("SELECT items FROM meal_log WHERE items IS NOT NULL UNION ALL SELECT items FROM meal_template WHERE items IS NOT NULL UNION ALL SELECT items FROM meal_plan_item")) {
        const v: unknown = JSON.parse(r.items);
        if (!Array.isArray(v) || !v.every(isFoodItem)) throw new Error('items');
      }
      for (const r of await t.all<{ x: string }>('SELECT instructions_tr x FROM exercise WHERE instructions_tr IS NOT NULL')) if (!strings(r.x)) throw new Error('exercise');
    });
  } catch (error) {
    if (error instanceof BackupError) throw error;
    throw new BackupError(tr('Yedek içindeki kayıtlar tutarsız; mevcut verilerine dokunulmadı.'));
  }
}
