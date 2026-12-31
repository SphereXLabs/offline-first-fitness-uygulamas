import { t } from '@/i18n';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { BodySheet } from '@/components/BodySheet';
import { ExerciseThumb } from '@/components/ExerciseMedia';
import { ExercisePreview } from '@/components/ExercisePreview';
import { FirstSteps } from '@/components/FirstSteps';
import { HelpBtn } from '@/components/Help';
import { NutritionSummary } from '@/components/NutritionSummary';
import { SupplementChecklist } from '@/components/SupplementChecklist';
import { C } from '@/components/theme';
import { Btn, Card, Icon, IconBtn, ListRow, Row, Screen, Section, T } from '@/components/ui';
import { getTarget, listMeals, sumMeals } from '@/db/repos/nutrition';
import { getNextDay, listDayBlocks } from '@/db/repos/programs';
import { latestWeight } from '@/db/repos/progress';
import { getSetting } from '@/db/repos/settings';
import { listSupplements } from '@/db/repos/supplements';
import { getActiveWorkout, startWorkout, trainedDays } from '@/db/repos/workouts';
import { blockSummary } from '@/domain/blockSummary';
import { addDays, fmtLong, fmtShort, relativeDay, weekdayName, weekdayOf, weekdayShort } from '@/domain/dates';
import { fmtNum } from '@/domain/text';
import { useDb, useLive, useToday } from '@/hooks/db';

export default function Home() {
  const db = useDb();
  const day = useToday();
  const [weighing, setWeighing] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const monday = addDays(day, -weekdayOf(day));
  const data = useLive(async (d) => {
    const [active, next, meals, target, weights, trained, supplements] = await Promise.all([
      getActiveWorkout(d), getNextDay(d, day), listMeals(d, day), getTarget(d, day), latestWeight(d), trainedDays(d, monday, addDays(monday, 6)), listSupplements(d),
    ]);
    const blocks = next ? await listDayBlocks(d, next.id) : [];
    const welcomed = await getSetting(d, 'welcomed');
    return { active, next, blocks, welcomed, total: sumMeals(meals), target, weights, trained: new Set(trained.map((t) => t.date)), hasSupplements: supplements.some((x) => x.is_active && x.timings.length) };
  }, [day, monday]);
  if (!data) return <Screen top>{null}</Screen>;
  if (!data.welcomed) return <Redirect href="/welcome" />;
  const { active, next, weights, blocks } = data;
  const when = next?.inDays == null ? t('Sırada') : next.inDays === 0 ? t('Bugün') : next.inDays === 1 ? t('Bugün dinlenme · yarın') : t('Bugün dinlenme · {0}', weekdayName((weekdayOf(day) + next.inDays) % 7));

  const start = async (dayId: number | null) => {
    await startWorkout(db, dayId);
    router.navigate('/workout');
  };

  return (
    <Screen top>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="hero" accessibilityRole="header" numberOfLines={2} style={{ flex: 1, fontSize: 28, lineHeight: 34 }}>{fmtLong(day)}</T>
        <HelpBtn topic="home" />
        <IconBtn icon="cog-outline" label={t('Ayarlar')} onPress={() => router.push('/settings')} />
      </Row>

      <Card style={{ gap: 16 }}>
        <Row style={{ gap: 0, justifyContent: 'space-between' }}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const w = weekdayShort(i);
            const d = addDays(monday, i);
            const done = data.trained.has(d);
            return (
              <View key={w} style={{ alignItems: 'center', gap: 6, flex: 1 }} accessible accessibilityLabel={`${fmtLong(d)}: ${done ? t('antrenman yapıldı') : t('kayıt yok')}`}>
                <T v="small" color={d === day ? C.text : C.faint} style={{ fontWeight: d === day ? '700' : '400' }}>{w}</T>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.green : C.raised, borderWidth: d === day && !done ? 1.5 : 0, borderColor: C.dim }}>
                  {done && <Icon name="check" size={18} color={C.bg} />}
                </View>
              </View>
            );
          })}
        </Row>
        {active ? (
          <>
            <View><T v="small">{t('Devam eden antrenman')}</T><T v="hero">{active.name}</T></View>
            <Btn kind="primary" icon="play" label={t('Antrenmana dön')} onPress={() => router.navigate('/workout')} />
          </>
        ) : next ? (
          <>
            <View><T v="small" color={next.inDays === 0 ? C.accent : C.dim}>{when} · {next.program_name}</T><T v="hero">{next.name}</T></View>
            {blocks.length > 0 && (
              <View>
                {blocks.map((b) => (
                  <Row key={b.id} style={{ gap: 10, paddingVertical: 4 }}>
                    <ExerciseThumb id={b.exercise_id} title={b.title} onPress={() => setPreview(b.exercise_id)} />
                    <View style={{ flex: 1 }}><T v="strong">{b.title}</T><T v="small">{blockSummary(b, false)}</T></View>
                  </Row>
                ))}
              </View>
            )}
            {next.block_count > 0
              ? <Btn kind={next.inDays ? 'plain' : 'primary'} icon="play" label={next.inDays ? t('Yine de bugün başlat') : t('Antrenmanı başlat')} onPress={() => start(next.id)} />
              : <Btn kind="primary" icon="plus" label={t('Bu güne hareket ekle')} onPress={() => router.push(`/program/${next.program_id}`)} />}
          </>
        ) : (
          <>
            <T color={C.dim}>{t('Henüz programın yok. Antrenörünün listesini içe aktar, kendin kur ya da boş bir antrenmanla başla.')}</T>
            <Btn kind="primary" icon="file-import-outline" label={t('Listemi içe aktar')} onPress={() => router.push('/import?kind=workout')} />
            <Btn icon="plus" label={t('Program oluştur')} onPress={() => router.navigate('/programs')} />
            <Btn icon="play" label={t('Boş antrenman başlat')} onPress={() => start(null)} />
          </>
        )}
      </Card>

      <FirstSteps />

      <Section title={t('Beslenme')} action={{ label: data.target ? t('Öğün ekle') : t('Hedef belirle'), onPress: () => router.navigate(`/nutrition?tab=meals&at=${Date.now()}`) }}>
        <Card><NutritionSummary total={data.total} target={data.target} /></Card>
      </Section>

      <Section title={t('Supplement')} action={{ label: t('Düzenle'), onPress: () => router.navigate(`/nutrition?tab=supplement&at=${Date.now()}`) }}>
        <Card>{data.hasSupplements ? <SupplementChecklist day={day} /> : <T color={C.dim}>{t('Kullandığın takviyeleri eklersen günlük listen burada görünür.')}</T>}</Card>
      </Section>

      <Section title={t('Kilo')}>
        <Card>
          <ListRow
            title={weights[0] ? `${fmtNum(weights[0].weight)} kg` : t('Kayıt yok')}
            sub={weights[0] ? `${relativeDay(weights[0].date, day)}${weights[1] ? ` · ${t('{0} tarihinde {1} kg', fmtShort(weights[1].date), fmtNum(weights[1].weight))}` : ''}` : t('İlk ölçümünü ekle')}
            right={<Btn icon="plus" label={t('Ekle')} onPress={() => setWeighing(true)} />}
          />
        </Card>
      </Section>
      {preview && <ExercisePreview id={preview} onClose={() => setPreview(null)} />}
      {weighing && <BodySheet day={day} onClose={() => setWeighing(false)} />}
    </Screen>
  );
}
