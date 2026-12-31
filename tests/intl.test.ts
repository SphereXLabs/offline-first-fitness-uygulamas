import { afterEach, describe, expect, it } from 'vitest';
import { EXTRA_LANGS, setLang } from '@/i18n';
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
