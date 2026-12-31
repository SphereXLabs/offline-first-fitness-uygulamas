/**
 * Egzersiz kütüphanesi servisi.
 *
 *  1. İlk açılış: uygulamaya gömülü anlık kopya SQLite'a yazılır → internet hiç olmasa da çalışır.
 *  2. Ardından GitHub'daki free-exercise-db JSON'ı çekilir, doğrulanır ve aynı tabloya işlenir.
 *     Ağ hatası kullanıcıyı etkilemez; Ayarlar'dan elle de tetiklenebilir.
 *
 * JSON verisi The Unlicense (public domain). Reponun FOTOĞRAFLARI bu kapsamda değildir ve
 * bilinçli olarak indirilmez; yerine MIT lisanslı kas haritası çizilir.
 */
import { t } from '@/i18n';
import type { Database } from '@/db/database';
import { setTurkishInstructions, upsertLibrary, type LibraryExercise } from '@/db/repos/exercises';
import { getSetting, setSetting } from '@/db/repos/settings';

export const LIBRARY_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
/** assets/data/exercises.json, instructions.tr.json veya hareket adı listeleri değişince artır. */
export const BUNDLE_VERSION = 3;
const MIN_EXPECTED = 500;
const MAX_BYTES = 10_000_000;

const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isStr).slice(0, 40).map((x) => x.slice(0, 2000)) : []);
const strOrNull = (v: unknown) => (isStr(v) ? v.slice(0, 100) : null);

/** Uzak veriye güvenme: bozuk kayıtları ele; liste beklenenden çok küçükse tamamını reddet. */
export function parseLibrary(json: unknown): LibraryExercise[] {
  if (!Array.isArray(json)) throw new Error(t('Egzersiz verisi beklenen biçimde değil.'));
  const byId = new Map<string, LibraryExercise>();
  for (const e of json) {
    if (!e || !isStr(e.id) || !isStr(e.name) || !isStr(e.category) || e.id.startsWith('custom:') || e.id.length > 200) continue;
    byId.set(e.id, {
      id: e.id,
      name: e.name.slice(0, 200),
      category: e.category.slice(0, 100),
      force: strOrNull(e.force),
      level: strOrNull(e.level),
      mechanic: strOrNull(e.mechanic),
      equipment: strOrNull(e.equipment),
      primaryMuscles: strList(e.primaryMuscles),
      secondaryMuscles: strList(e.secondaryMuscles),
      instructions: strList(e.instructions),
    });
  }
  if (byId.size < MIN_EXPECTED) throw new Error(t('Egzersiz verisi eksik görünüyor; mevcut kütüphane korundu.'));
  return [...byId.values()];
}

export async function seedLibrary(db: Database, loadBundle: () => unknown, loadTurkish: () => unknown) {
  if ((await getSetting(db, 'library_bundle')) >= BUNDLE_VERSION) return;
  const list = parseLibrary(loadBundle());
  await db.tx(async (t) => {
    await upsertLibrary(t, list);
    await setTurkishInstructions(t, loadTurkish() as Parameters<typeof setTurkishInstructions>[1]);
    await setSetting(t, 'library_bundle', BUNDLE_VERSION);
  });
}

export async function syncLibrary(db: Database, fetcher: typeof fetch = fetch, timeoutMs = 20000): Promise<number> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let list: LibraryExercise[];
  try {
    const response = await fetcher(LIBRARY_URL, { signal: abort.signal });
    if (!response.ok) throw new Error(t('Sunucu yanıtı: {0}', response.status));
    const text = await response.text();
    if (text.length > MAX_BYTES) throw new Error(t('Egzersiz verisi beklenen biçimde değil.'));
    list = parseLibrary(JSON.parse(text));
  } finally {
    clearTimeout(timer);
  }
  await db.tx(async (t) => {
    await upsertLibrary(t, list);
    await setSetting(t, 'library_synced_at', Date.now());
  });
  return list.length;
}

/** Kurulumdan sonra bir kez, sessizce. Başarısız olursa sonraki açılışta yeniden denenir. */
export async function syncLibraryOnce(db: Database) {
  if (await getSetting(db, 'library_synced_at')) return;
  await syncLibrary(db).catch(() => {});
}
