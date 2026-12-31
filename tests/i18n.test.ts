import { afterEach, describe, expect, it } from 'vitest';
import { EN } from '@/i18n/en';
import { EXTRA_LANGS, LANGUAGES, bestLang, setLang, t, type Lang } from '@/i18n';
import { DE } from '@/i18n/de';
import { ES } from '@/i18n/es';
import { FR } from '@/i18n/fr';
import { IT } from '@/i18n/it';
import { PT } from '@/i18n/pt';
import { EXERCISE_ALIASES_INTL, EXERCISE_NAMES_INTL, intlRows } from '@/domain/exerciseNamesIntl';
import { FOOD_NAMES_INTL, foodRows } from '@/domain/foodNames';
import { markerRows } from '@/domain/markerNames';
import { buildMatchIndex, matchExercise, SURE } from '@/domain/exerciseMatch';
import { buildFoodIndex, FOODS, parseFoods } from '@/domain/foods';
import { guide } from '@/domain/guide';
import { MUSCLES, TIMINGS } from '@/domain/labels';
import { fmtDay } from '@/domain/dates';
import { fmtNum } from '@/domain/text';
import { searchExercises, getExercise } from '@/db/repos/exercises';
import { bundle, openTestDb } from './helpers';
import { scan } from './i18nKeys';

afterEach(() => setLang('tr'));
const { keys, loose, dynamic } = scan();
const DICTS = { en: EN, de: DE, fr: FR, es: ES, it: IT, pt: PT };
const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();

describe('dil', () => {
  it.each(Object.entries(DICTS))('her metnin karşılığı vardır, fazlası yoktur, yer tutucular aynıdır: %s', (l, dict) => {
    expect([...keys.keys()].filter((k) => !(k in dict))).toEqual([]);
    expect(Object.keys(dict).filter((k) => !keys.has(k))).toEqual([]);
    expect(Object.entries(dict).filter(([tr, x]) => holes(tr) !== holes(x) || !x.trim() || /^\s/.test(tr) !== /^\s/.test(x) || /\s$/.test(tr) !== /\s$/.test(x))).toEqual([]);
    expect(Object.values(dict).filter((x) => (l === 'en' ? /[çğışÇĞİŞ]/ : /[ğışĞİŞ]/).test(x))).toEqual([]);
    expect(dynamic).toEqual([]);
  });
  it('arayüzde çeviriye girmemiş Türkçe metin yoktur', () => {
    expect(loose.filter((x) => !/: Türkçe$|schema\.ts|LanguagePicker/.test(x))).toEqual([]);
  });
  it('dil değişince modül sabitleri, tarih ve sayılar da değişir', () => {
    expect([MUSCLES.chest.label, TIMINGS[3].short, fmtNum(2.5), t('Kaydet')]).toEqual(['Göğüs', 'Yatmadan önce', '2,5', 'Kaydet']);
    const day = fmtDay('2026-03-12');
    setLang('en');
    expect([MUSCLES.chest.label, TIMINGS[3].short, fmtNum(2.5), t('Kaydet')]).toEqual(['Chest', 'Before bed', '2.5', 'Save']);
    expect(fmtDay('2026-03-12')).not.toBe(day);
    expect(guide().every((g) => !/[ğışĞİŞ]/.test(g.title + g.intro + g.steps.join()))).toBe(true);
  });
  it('hareket adı ve anlatımı seçili dilde gelir; arama iki dilde de çalışır', async () => {
    const db = await openTestDb();
    const tr = (await getExercise(db, 'Barbell_Bench_Press_-_Medium_Grip'))!;
    setLang('en');
    const en = (await getExercise(db, 'Barbell_Bench_Press_-_Medium_Grip'))!;
    expect(en.instructions).not.toEqual(tr.instructions);
    expect(en.instructions).toEqual(tr.instructionsEn);
    expect(tr.instructions.join()).toMatch(/[ğış]/);
    expect(en.autoTranslated).toBe(false);
    for (const q of ['göğüs', 'chest press']) expect((await searchExercises(db, { query: q })).length).toBeGreaterThan(0);
    const missing = await db.all('SELECT id FROM exercise WHERE instructions_tr IS NULL AND instructions <> \'[]\'');
    expect(missing).toEqual([]);
  });
  it('telefonun dil sırasından desteklenen ilk dil seçilir; yoksa İngilizce', () => {
    expect([bestLang(['pt']), bestLang(['ja', 'it']), bestLang(['ja']), bestLang([null, 'tr']), bestLang([])]).toEqual(['pt', 'it', 'en', 'tr', 'en']);
  });
  it('ad tabloları eksiksizdir', () => {
    const ids = new Set<string>(bundle().map((e: { id: string }) => e.id));
    expect(intlRows().filter((r) => r.length !== 6 || !ids.has(r[0]) || r.some((c) => !c.trim()))).toEqual([]);
    const foods = new Set(FOODS.map((f) => f.id));
    expect(foodRows().filter((r) => r.length !== 6 || !foods.has(r[0]) || r.some((c) => !c.trim()))).toEqual([]);
    expect(foodRows().length).toBe(foods.size);
    expect(markerRows().filter((r) => r.some((c) => !c.trim()))).toEqual([]);
    expect(LANGUAGES.map((l) => l.id)).toEqual(['tr', 'en', ...EXTRA_LANGS]);
  });
  it.each(EXTRA_LANGS)('ekranda görünen hareket ve besin adı yazıldığında aynı kayda döner: %s', (l) => {
    setLang(l);
    const index = buildMatchIndex(bundle());
    const wrong: string[] = [];
    for (const [id, name] of Object.entries(EXERCISE_NAMES_INTL[l])) {
      for (const x of [name, ...(EXERCISE_ALIASES_INTL[l][id] ?? [])]) {
        const [got] = matchExercise(index, x);
        if (got?.id !== id || got.score < SURE) wrong.push(`${x} → ${got?.id} ${got?.score} (${id})`);
      }
    }
    const foods = buildFoodIndex();
    for (const [id, names] of Object.entries(FOOD_NAMES_INTL[l])) {
      for (const x of names) {
        const got = parseFoods(foods, `100 g ${x}`);
        if (got.length !== 1 || got[0].id !== id || got[0].g !== 100) wrong.push(`${x} → ${got.map((y) => `${y.id} ${y.g}`)} (${id})`);
      }
    }
    expect(wrong).toEqual([]);
  });
  it.each(LANGUAGES.map((l) => l.id).filter((l): l is Exclude<Lang, 'tr'> => l !== 'tr'))('rehber, tarih ve hareket anlatımı o dildedir: %s', async (l) => {
    const db = await openTestDb();
    const tr = (await getExercise(db, 'Barbell_Squat'))!;
    const day = fmtDay('2026-03-12');
    setLang(l);
    expect(fmtDay('2026-03-12')).not.toBe(day);
    expect(guide().every((g) => !/[ğışĞİŞ]/.test(g.title + g.intro + g.steps.join()))).toBe(true);
    const x = (await getExercise(db, 'Barbell_Squat'))!;
    expect(x.instructions).not.toEqual(tr.instructions);
    expect(x.instructions).toHaveLength(l === 'en' ? tr.instructionsEn.length : tr.instructions.length);
    expect(x.autoTranslated).toBe(false);
    expect((await searchExercises(db, { query: 'squat' })).length).toBeGreaterThan(0);
  });
});
