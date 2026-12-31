import { useEffect, useState } from 'react';
import { FoodItems, useFoodIndex } from '@/components/FoodItems';
import { Totals } from '@/components/MealSheet';
import { C } from '@/components/theme';
import { Btn, Card, Field, IconBtn, Row, Section, T, WeekdayPicker } from '@/components/ui';
import { getTarget, importPlan } from '@/db/repos/nutrition';
import { parseTime } from '@/domain/dates';
import { sumItems } from '@/domain/foods';
import { fmtNum } from '@/domain/text';
import { useDb, useToday } from '@/hooks/db';
import { t } from '@/i18n';
import { parseNutrition, type ParsedMeal, type ParsedNutrition } from '@/import/nutrition';

interface EditMeal extends Omit<ParsedMeal, 'time'> { time: string }

export function NutritionReview({ text, onSaved }: { text: string; onSaved: (title: string, href: string) => Promise<void> }) {
  const db = useDb();
  const today = useToday();
  const index = useFoodIndex();
  const [meals, setMeals] = useState<EditMeal[] | null>(null);
  const [rest, setRest] = useState<Pick<ParsedNutrition, 'target' | 'ignored'> | null>(null);
  const [name, setName] = useState(t('Beslenme listem'));
  const [withTarget, setWithTarget] = useState(true);
  const [saving, setSaving] = useState(false);
  const ready = !!index;
  useEffect(() => {
    if (!index) return;
    const r = parseNutrition(text, index);
    setMeals(r.meals.map((m) => ({ ...m, time: m.time ?? '' })));
    setRest(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, ready]);
  if (!index || !meals || !rest) return null;
  if (!meals.length) return <T color={C.dim}>{t('Bu metinde öğün bulamadım. "Kahvaltı: 3 yumurta, 2 dilim ekmek" gibi yazıp yeniden dene.')}</T>;
  const { target, ignored } = rest;
  const hasTarget = Object.values(target).some((v) => v != null);
  const set = (i: number, patch: Partial<EditMeal>) => setMeals(meals.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const foods = meals.flatMap((m) => m.items);
  const doubt = foods.filter((x) => x.unsure).length;
  const days = new Set(meals.flatMap((m) => m.weekdays));
  const badTime = meals.some((m) => m.time.trim() && !parseTime(m.time));

  const save = async () => {
    setSaving(true);
    try {
      const old = await getTarget(db, today);
      await importPlan(db, name.trim() || t('Beslenme listem'), meals.filter((m) => m.items.length).flatMap((m) =>
        (m.weekdays.length ? m.weekdays : [null]).map((weekday) => ({ name: m.name.trim() || t('Öğün'), time: parseTime(m.time), weekday, text: m.text, items: m.items, ...sumItems(m.items) }))),
      withTarget && hasTarget ? {
        valid_from: today, pattern: old?.pattern ?? 'regular', window_start: old?.window_start ?? null, window_end: old?.window_end ?? null,
        kcal: target.kcal ?? old?.kcal ?? null, protein: target.protein ?? old?.protein ?? null, carbs: target.carbs ?? old?.carbs ?? null, fat: target.fat ?? old?.fat ?? null,
      } : null);
      await onSaved(name.trim(), '/nutrition?tab=meals');
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Card style={{ gap: 6 }}>
        <T v="title">{t('{0} öğün, {1} besin okundu', meals.length, foods.length)}</T>
        <T color={C.dim}>{doubt ? t('{0} besinden emin değilim; soru işaretli olanlara dokunup karşılığını seç.', doubt) : t('≈ işaretli gramlar ortalama ölçüdür; biliyorsan düzelt.')}</T>
      </Card>
      <Field label={t('Liste adı')} value={name} onChangeText={setName} selectTextOnFocus />
      {hasTarget && (
        <Btn icon={withTarget ? 'checkbox-marked' : 'checkbox-blank-outline'} onPress={() => setWithTarget(!withTarget)}
          label={t('Hedefimi de ayarla: {0}', [target.kcal && `${fmtNum(target.kcal, 0)} kcal`, target.protein && t('{0} g protein', fmtNum(target.protein, 0))].filter(Boolean).join(', ') || t('listedeki değerler'))} />
      )}
      {!days.size && meals.length > 1 && <Card><T v="small">{t('Listenin günlük toplamı')}</T><Totals items={foods} /></Card>}
      {meals.map((m, i) => (
        <Card key={i} style={{ gap: 8 }}>
          <Row style={{ alignItems: 'flex-end', gap: 8 }}>
            <Field label={t('Öğün')} value={m.name} onChangeText={(v) => set(i, { name: v })} style={{ flex: 2 }} />
            <Field label={t('Saat')} value={m.time} onChangeText={(v) => set(i, { time: v })} placeholder="–" keyboardType="numbers-and-punctuation" style={{ flex: 1 }} error={m.time.trim() && !parseTime(m.time) ? t('SS:DD') : null} />
            <IconBtn icon="trash-can-outline" label={t('{0} çıkar', m.name)} onPress={() => setMeals(meals.filter((_, j) => j !== i))} />
          </Row>
          {days.size > 0 && <WeekdayPicker value={m.weekdays} onChange={(weekdays) => set(i, { weekdays })} />}
          {/\s(veya|ya da|or)\s/i.test(m.text) && <T v="small">{t('Seçenekli satırda ilk seçenek hesaba katıldı: {0}', m.text.split('\n').find((l) => /\s(veya|ya da|or)\s/i.test(l)))}</T>}
          <FoodItems items={m.items} onChange={(items) => set(i, { items })} index={index} />
          <Totals items={m.items} />
        </Card>
      ))}
      {ignored.length > 0 && <Section title={t('Atlanan satırlar')}><T v="small">{ignored.join('\n').replace(/\t/g, '  ')}</T></Section>}
      <Btn kind="primary" icon="check" label={t('Kabul et ve kaydet')} disabled={saving || badTime || !meals.some((m) => m.items.length)} onPress={save} />
    </>
  );
}
