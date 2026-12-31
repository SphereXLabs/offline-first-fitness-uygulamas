import { afterEach, describe, expect, it } from 'vitest';
import { intlRows } from '@/domain/exerciseNamesIntl';
import { foodRows } from '@/domain/foodNames';
import { markerRows } from '@/domain/markerNames';
import { umlauts } from '@/domain/umlauts';
import { EXTRA_LANGS, inLang, setLang } from '@/i18n';
import { guessKind } from '@/import/lab';
import { sampleText } from '@/import/samples';
import { INTL } from './corpus/intl';
import { scoreFoods, scoreLabs, scoreNutrition, scoreWorkouts } from './score';

afterEach(() => setLang('tr'));

describe.each(EXTRA_LANGS)('%s belgeleri okunur', (l) => {
  const c = INTL[l];
  it('antrenman listeleri', () => { setLang(l); expect(scoreWorkouts(c.workouts).errors).toEqual([]); });
  it('besin satırları', () => { setLang(l); expect(scoreFoods(c.foods).errors).toEqual([]); });
  it('beslenme listesi', () => { setLang(l); expect(scoreNutrition(c.nutrition).errors).toEqual([]); });
  it('kan tahlili', () => { setLang(l); expect(scoreLabs(c.labs).errors).toEqual([]); });
  it('belge türü', () => {
    setLang(l);
    expect([...c.workouts.map((x) => guessKind(x.text)), ...c.nutrition.map((x) => guessKind(x.text)), ...c.labs.map((x) => guessKind(x.text))]).toEqual(['workout', 'workout', 'nutrition', 'lab']);
    expect((['workout', 'nutrition', 'lab'] as const).map((k) => guessKind(sampleText(k)))).toEqual(['workout', 'nutrition', 'lab']);
  });
});

describe('Almanca noktasız yazılış', () => {
  const plain = (s: string) => s.replace(/[äöüÄÖÜ]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' })[c]!);
  it('bütün Almanca adlar geri çevrilir, noktalı yazılış değişmez', () => {
    inLang('de', () => {
      const names = [...intlRows(), ...foodRows(), ...markerRows()].flatMap((r) => r[1].split(';'));
      expect(names.filter((n) => umlauts(n) !== n && n.includes('ü'))).toEqual([]);
      expect([...new Set(names.filter((n) => umlauts(plain(n)) !== umlauts(n)).map((n) => `${n} | ${umlauts(plain(n))}`))]).toEqual([]);
      for (const s of ['Toe Touch', 'neue Steuer', 'aerob', 'Quelle', 'aktuell', 'Blue Cheese', 'Bauer', 'Israel', 'Goblet Squat', 'zuerst', 'Pueblo', 'Aloe']) expect(umlauts(s)).toBe(s);
    });
    expect(umlauts('Saetze')).toBe('Saetze');
  });
  it('noktasız Almanca belgeler aynı okunur', () => {
    setLang('de');
    const c = INTL.de;
    const flat = <T extends { text: string }>(xs: T[]) => xs.map((x) => ({ ...x, text: plain(x.text) }));
    expect(scoreWorkouts(flat(c.workouts)).errors).toEqual([]);
    expect(scoreNutrition(flat(c.nutrition)).errors).toEqual([]);
    expect(scoreLabs(flat(c.labs)).errors).toEqual([]);
    expect(scoreFoods(c.foods.map(([text, ...rest]) => [plain(text), ...rest] as (typeof c.foods)[number])).errors).toEqual([]);
  });
});
