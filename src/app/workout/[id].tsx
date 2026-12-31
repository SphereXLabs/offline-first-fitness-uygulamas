import { t } from '@/i18n';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { C } from '@/components/theme';
import { Btn, Card, confirm, Empty, Row, Screen, T } from '@/components/ui';
import { deleteWorkout, getItems, getWorkout } from '@/db/repos/workouts';
import { fmtDay } from '@/domain/dates';
import { fmtNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';

export default function WorkoutDetail() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const db = useDb();
  const data = useLive(async (d) => ({ workout: await getWorkout(d, id), items: await getItems(d, id) }), [id]);
  if (!data) return <Screen>{null}</Screen>;
  const { workout: w, items } = data;
  if (!w) return <Screen><Empty text={t('Bu kayıt silinmiş.')} /></Screen>;
  const sets = items.filter((i) => i.kind === 'strength').flatMap((i) => i.sets).filter((x) => x.done);
  const volume = sets.reduce((sum, x) => sum + (x.weight ?? 0) * (x.reps ?? 0), 0);
  const stats = [
    { label: t('Süre'), value: w.finished_at ? `${Math.max(1, Math.round((w.finished_at - w.started_at) / 60000))} ${t('dk')}` : t('Sürüyor') },
    { label: t('Set'), value: String(sets.length) },
    { label: t('Toplam'), value: `${fmtNum(volume, 0)} kg` },
  ];
  return (
    <Screen>
      <View><T v="hero" accessibilityRole="header">{w.name}</T><T v="small">{fmtDay(w.date)}</T></View>
      <Row>{stats.map((x) => <View key={x.label} style={{ flex: 1 }}><T v="small">{x.label}</T><T v="number">{x.value}</T></View>)}</Row>
      {!!w.notes && <Card><T>{w.notes}</T></Card>}
      {items.map((i) => (
        <Card key={i.id} style={{ gap: 6 }}>
          <T v="title">{i.title}</T>
          {i.sets.map((x, n) => (
            <Row key={x.id}>
              <T color={C.dim} style={{ width: 24 }}>{n + 1}</T>
              <T style={{ flex: 1 }}>
                {i.kind === 'cardio'
                  ? [x.duration_min != null && t('{0} dk', fmtNum(x.duration_min)), x.distance_km != null && `${fmtNum(x.distance_km)} km`, x.pace].filter(Boolean).join(' · ') || t('Tamamlandı')
                  : t('{0}{1} tekrar', x.weight != null ? `${fmtNum(x.weight)} kg × ` : '', x.reps ?? '–')}
              </T>
              {x.rir != null && <T v="small">RIR {x.rir}</T>}
            </Row>
          ))}
          {!!i.notes && <T v="small">{i.notes}</T>}
        </Card>
      ))}
      {w.finished_at != null && <Btn kind="danger" label={t('Kaydı sil')} onPress={() => confirm(t('Antrenman silinsin mi?'), t('Bu kayıt kalıcı olarak silinir.'), t('Sil'), () => { router.back(); void deleteWorkout(db, id); })} />}
    </Screen>
  );
}
