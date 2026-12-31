import { EXERCISE_NAMES_TR } from '@/domain/exerciseNames';
import { EXERCISE_NAMES_INTL } from '@/domain/exerciseNamesIntl';
import { equipmentLabel, muscleLabel } from '@/domain/labels';
import { fold } from '@/domain/text';
import { EXTRA_LANGS, extraLang, getLang, inLang, isEn, LANGUAGES, type ExtraLang } from '@/i18n';
import type { Database, Queryable, SqlValue } from '../database';

/** free-exercise-db kaydının kullandığımız alanları. Görseller bilinçli olarak alınmaz (bkz. README › Telif). */
export interface LibraryExercise {
  id: string;
  name: string;
  force: string | null;
  level: string | null;
  mechanic: string | null;
  equipment: string | null;
  category: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
}

export interface Exercise {
  id: string;
  source: 'library' | 'custom';
  name: string;
  nameTr: string | null;
  title: string;
  category: string;
  equipment: string | null;
  level: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  /** Özgün metin (kütüphane hareketlerinde İngilizce) */
  instructionsEn: string[];
  /** Gösterilen metin makine çevirisi */
  autoTranslated: boolean;
  atHome: boolean;
  atGym: boolean;
  isFavorite: boolean;
  externalUrl: string | null;
}

export type Place = 'home' | 'gym';

type NameColumn = `name_${ExtraLang}`;
interface Row extends Record<NameColumn, string | null> {
  id: string;
  source: 'library' | 'custom';
  name: string;
  name_tr: string | null;
  category: string;
  equipment: string | null;
  level: string | null;
  primary_muscles: string;
  secondary_muscles: string;
  instructions: string;
  instructions_tr: string | null;
  instructions_auto: number;
  at_home: number;
  at_gym: number;
  is_favorite: number;
  external_url: string | null;
}

/**
 * Almanca, Fransızca, İspanyolca, İtalyanca ve Portekizce anlatımlar veritabanına yazılmaz: her biri ~1 MB'tır
 * ve aynı anda yalnızca seçili dil gerekir. Uygulamaya gömülü dosya ilk ihtiyaçta okunur.
 */
type Instructions = Record<string, [auto: number, steps: string[]]>;
let loaders: Partial<Record<ExtraLang, () => unknown>> = {};
let loaded: { lang: ExtraLang; map: Instructions } | null = null;
export const registerInstructions = (l: typeof loaders) => { loaders = l; loaded = null; };
function localInstructions(id: string) {
  const l = extraLang();
  if (!l || !loaders[l]) return undefined;
  if (loaded?.lang !== l) loaded = { lang: l, map: loaders[l]() as Instructions };
  return Object.hasOwn(loaded.map, id) ? loaded.map[id] : undefined;
}

function localText(r: Row): Pick<Exercise, 'title' | 'instructions' | 'autoTranslated'> {
  const l = getLang();
  const original = () => JSON.parse(r.instructions) as string[];
  if (l === 'en') return { title: r.name, instructions: original(), autoTranslated: false };
  if (l === 'tr') return { title: r.name_tr ?? r.name, instructions: r.instructions_tr ? JSON.parse(r.instructions_tr) : original(), autoTranslated: !!r.instructions_tr && !!r.instructions_auto };
  const x = localInstructions(r.id);
  return { title: r[`name_${l}`] ?? r.name, instructions: x?.[1] ?? original(), autoTranslated: !!x?.[0] };
}

const toExercise = (r: Row): Exercise => ({
  id: r.id,
  source: r.source,
  name: r.name,
  nameTr: r.name_tr,
  category: r.category,
  equipment: r.equipment,
  level: r.level,
  primaryMuscles: JSON.parse(r.primary_muscles),
  secondaryMuscles: JSON.parse(r.secondary_muscles),
  instructionsEn: JSON.parse(r.instructions),
  ...localText(r),
  atHome: !!r.at_home,
  atGym: !!r.at_gym,
  isFavorite: !!r.is_favorite,
  externalUrl: r.external_url,
});

/** Seçili dilde hareket adı (SQL parçası). */
export const titleSql = (alias = '') => (isEn() ? `${alias}name` : `COALESCE(${alias}name_${getLang()}, ${alias}name)`);

const GYM_ONLY = new Set(['barbell', 'e-z curl bar', 'machine', 'cable', 'other']);
export const defaultPlaces = (equipment: string | null) => ({
  atHome: !(equipment && GYM_ONLY.has(equipment)),
  atGym: true,
});

const searchText = (names: (string | null | undefined)[], muscles: string[], equipment: string | null) =>
  // Kas ve ekipman adları her dilde aranabilir; dil değişince dizin yenilenmez
  [...new Set(fold([...names, ...muscles, equipment, ...LANGUAGES.flatMap((l) => inLang(l.id, () => [...muscles.map(muscleLabel), equipmentLabel(equipment)]))].filter(Boolean).join(' ')).split(' '))].join(' ');

const COLUMNS =
  'id, source, name, name_tr, category, equipment, level, mechanic, force, primary_muscles, secondary_muscles, instructions, search_text, at_home, at_gym, name_de, name_fr, name_es, name_it, name_pt';
const CHUNK = 40;

/**
 * Kütüphaneyi ekler/günceller. Kullanıcının etiketi, favorisi ve sabitlediği link korunur;
 * kaynaktan silinen hareketler yerelde kalır (geçmiş antrenmanlar onlara bağlı olabilir).
 */
export async function upsertLibrary(t: Queryable, list: LibraryExercise[]) {
  for (let i = 0; i < list.length; i += CHUNK) {
    const chunk = list.slice(i, i + CHUNK);
    const params: SqlValue[] = chunk.flatMap((e) => {
      const tr = EXERCISE_NAMES_TR[e.id] ?? null;
      const intl = EXTRA_LANGS.map((l) => EXERCISE_NAMES_INTL[l][e.id] ?? null);
      const place = defaultPlaces(e.equipment);
      return [
        e.id, 'library', e.name, tr, e.category, e.equipment, e.level, e.mechanic, e.force,
        JSON.stringify(e.primaryMuscles), JSON.stringify(e.secondaryMuscles), JSON.stringify(e.instructions),
        searchText([e.name, tr, ...intl], e.primaryMuscles, e.equipment), Number(place.atHome), Number(place.atGym), ...intl,
      ];
    });
    const values = chunk.map(() => `(${Array(20).fill('?').join(',')})`).join(',');
    await t.run(
      `INSERT INTO exercise (${COLUMNS}) VALUES ${values}
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name, name_tr = excluded.name_tr, ${EXTRA_LANGS.map((l) => `name_${l} = excluded.name_${l}`).join(', ')}, category = excluded.category, equipment = excluded.equipment,
         level = excluded.level, mechanic = excluded.mechanic, force = excluded.force,
         primary_muscles = excluded.primary_muscles, secondary_muscles = excluded.secondary_muscles,
         instructions = excluded.instructions, search_text = excluded.search_text,
         at_home = CASE WHEN tags_customized THEN at_home ELSE excluded.at_home END,
         at_gym  = CASE WHEN tags_customized THEN at_gym  ELSE excluded.at_gym  END`,
      params,
    );
  }
}

/** İçe aktarma eşleştiricisi için tüm adlar. */
export const listExerciseNames = (db: Queryable) => db.all<{ id: string; name: string; title: string }>(`SELECT id, name, ${titleSql()} AS title FROM exercise`);
export async function getExercises(db: Queryable, ids: string[]) {
  if (!ids.length) return [];
  return (await db.all<Row>(`SELECT * FROM exercise WHERE id IN (${ids.map(() => '?').join(',')})`, ids)).map(toExercise);
}

export interface ExerciseFilter {
  query?: string;
  place?: Place | null;
  muscle?: string | null;
  kind?: 'strength' | 'cardio' | null;
  favorites?: boolean;
}

export async function searchExercises(db: Queryable, f: ExerciseFilter, limit = 80): Promise<Exercise[]> {
  const where: string[] = [];
  const params: SqlValue[] = [];
  for (const word of fold(f.query ?? '').split(' ').filter(Boolean)) {
    where.push('search_text LIKE ?');
    params.push(`%${word}%`);
  }
  if (f.place) where.push(f.place === 'home' ? 'at_home = 1' : 'at_gym = 1');
  if (f.muscle) {
    where.push('primary_muscles LIKE ?');
    params.push(`%"${f.muscle}"%`);
  }
  if (f.kind) where.push(f.kind === 'cardio' ? "category = 'cardio'" : "category <> 'cardio'");
  if (f.favorites) where.push('is_favorite = 1');
  const rows = await db.all<Row>(
    `SELECT * FROM exercise ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY is_favorite DESC, source = 'custom' DESC, ${isEn() ? '' : `name_${getLang()} IS NULL, `}category = 'stretching', ${titleSql()} LIMIT ?`,
    [...params, limit],
  );
  return rows.map(toExercise);
}

export async function getExercise(db: Queryable, id: string) {
  const row = await db.get<Row>('SELECT * FROM exercise WHERE id = ?', [id]);
  return row && toExercise(row);
}

export const setPlaces = (db: Queryable, id: string, atHome: boolean, atGym: boolean) =>
  db.run('UPDATE exercise SET at_home = ?, at_gym = ?, tags_customized = 1 WHERE id = ?', [Number(atHome), Number(atGym), id]);

export const setFavorite = (db: Queryable, id: string, on: boolean) =>
  db.run('UPDATE exercise SET is_favorite = ? WHERE id = ?', [Number(on), id]);

export const setExternalUrl = (db: Queryable, id: string, url: string | null) =>
  db.run('UPDATE exercise SET external_url = ? WHERE id = ?', [url, id]);

interface CustomInput { name: string; kind: 'strength' | 'cardio'; muscle: string | null; equipment: string | null; atHome: boolean; atGym: boolean }
export const createCustomExercise = (db: Database, e: CustomInput) => insertCustomExercise(db, e);
export async function insertCustomExercise(db: Queryable, e: CustomInput) {
  const id = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const muscles = e.muscle ? [e.muscle] : [];
  await db.run(
    `INSERT INTO exercise (id, source, name, category, equipment, primary_muscles, search_text, at_home, at_gym, tags_customized)
     VALUES (?, 'custom', ?, ?, ?, ?, ?, ?, ?, 1)`,
    [id, e.name, e.kind, e.equipment, JSON.stringify(muscles), searchText([e.name], muscles, e.equipment), Number(e.atHome), Number(e.atGym)],
  );
  return id;
}

/** Türkçe anlatımlar: [makine çevirisi mi, adımlar]. Kütüphane yüklendikten sonra bir kez yazılır. */
export async function setTurkishInstructions(t: Queryable, map: Record<string, [number, string[]]>) {
  const rows = Object.entries(map);
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    await t.run(
      `WITH v(id, tr, auto) AS (VALUES ${chunk.map(() => '(?,?,?)').join(',')})
       UPDATE exercise SET instructions_tr = v.tr, instructions_auto = v.auto FROM v WHERE exercise.id = v.id`,
      chunk.flatMap(([id, [auto, steps]]) => [id, JSON.stringify(steps), auto]),
    );
  }
}
