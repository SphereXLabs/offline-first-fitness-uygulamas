import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { activatePlan, deleteMeal, deletePlan, listPlans, planMealsFor, readItems, saveMeal, type MealLog, type PlanMeal } from '@/db/repos/nutrition';
import { nowTime, weekdayOf } from '@/domain/dates';
import { fmtNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { Sheet } from './Sheet';
import { C } from './theme';
import { Btn, Card, confirm, Divider, Icon, IconBtn, ListRow, Row, Section, T } from './ui';

/** İçe aktarılan beslenme listesinin o güne düşen öğünleri; işaretlenen öğün günlüğe yazılır. */
export function PlanToday({ day, meals }: { day: string; meals: MealLog[] }) {
  const db = useDb();
  const [managing, setManaging] = useState(false);
  const data = useLive(async (d) => ({ plans: await listPlans(d), list: await planMealsFor(d, weekdayOf(day)) }), [day]);
  if (!data) return null;
  if (!data.plans.length) return <Btn icon="file-import-outline" label={t('Beslenme listemi içe aktar')} onPress={() => router.push('/import?kind=nutrition')} />;
  const toggle = (p: PlanMeal) => {
    const done = meals.find((m) => m.plan_item_id === p.id);
    if (done) void deleteMeal(db, done.id);
    else void saveMeal(db, null, { name: p.name, date: day, time: p.time ?? nowTime(), kcal: p.kcal, protein: p.protein, carbs: p.carbs, fat: p.fat, items: readItems(p.items), planItemId: p.id }, false);
  };
  return (
    <Section title={t('Listemdeki öğünler')} action={{ label: t('Listelerim'), onPress: () => setManaging(true) }}>
      <Card style={{ gap: 4 }}>
        {data.list.length === 0 && <T color={C.dim}>{data.plans.some((p) => p.is_active) ? t('Listende bu güne öğün yok.') : t('Etkin beslenme listen yok.')}</T>}
        {data.list.map((p, i) => {
          const done = meals.some((m) => m.plan_item_id === p.id);
          return (
            <View key={p.id}>
              {i > 0 && <Divider />}
              <Pressable onPress={() => toggle(p)} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`${p.name}, ${fmtNum(p.kcal, 0)} kcal`} style={({ pressed }) => ({ paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <Icon name={done ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} color={done ? C.green : C.dim} size={26} />
                  <View style={{ flex: 1 }}>
                    <T v="strong">{[p.time, p.name].filter(Boolean).join(' · ')}</T>
                    <T v="small">{p.text.replace(/\n/g, ', ')}</T>
                  </View>
                  <T v="number">{fmtNum(p.kcal, 0)}</T>
                </Row>
              </Pressable>
            </View>
          );
        })}
      </Card>
      {managing && (
        <Sheet title={t('Beslenme listelerim')} onClose={() => setManaging(false)} footer={<Btn kind="primary" icon="file-import-outline" label={t('Yeni liste içe aktar')} onPress={() => { setManaging(false); router.push('/import?kind=nutrition'); }} />}>
          <View>
            {data.plans.map((p) => (
              <Row key={p.id}>
                <View style={{ flex: 1 }}>
                  <ListRow title={p.name} sub={`${t('{0} öğün', p.meal_count)}${p.is_active ? ` · ${t('Etkin')}` : ''}`} icon={p.is_active ? 'check-circle' : 'circle-outline'} iconColor={p.is_active ? C.green : C.dim} onPress={() => activatePlan(db, p.id, !p.is_active)} right={null} />
                </View>
                <IconBtn icon="trash-can-outline" label={t('{0} sil', p.name)} onPress={() => confirm(t('{0} silinsin mi?', p.name), t('Günlüğe yazdığın öğünler kalır.'), t('Sil'), () => void deletePlan(db, p.id))} />
              </Row>
            ))}
          </View>
          <T v="small">{t('Etkin listeye dokunursan kapanır; başka listeye dokunursan ona geçilir.')}</T>
        </Sheet>
      )}
    </Section>
  );
}
