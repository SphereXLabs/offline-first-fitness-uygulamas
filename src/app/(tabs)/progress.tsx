import { t } from '@/i18n';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BodySheet } from '@/components/BodySheet';
import { Header } from '@/components/Help';
import { LineChart } from '@/components/LineChart';
import { Btn, Card, Chip, Divider, Empty, HScroll, ListRow, Screen, Section, Segmented, T } from '@/components/ui';
import { listBody, listResults, listTests } from '@/db/repos/progress';
import { listWorkouts } from '@/db/repos/workouts';
import { fmtDay } from '@/domain/dates';
import { BODY_METRICS, type BodyMetric } from '@/domain/labels';
import { fmtNum } from '@/domain/text';
import { useLive, useToday } from '@/hooks/db';

const tabs = () => [{ value: 'body', label: t('Ölçüler') }, { value: 'lab', label: t('Kan testi') }, { value: 'history', label: t('Antrenman') }] as const;

type TabKey = ReturnType<typeof tabs>[number]['value'];

export default function Progress() {
  const [tab, setTab] = useState<TabKey>('body');
  const params = useLocalSearchParams<{ tab?: TabKey }>();
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params.tab]);
  return (
    <Screen top>
      <Header title={t('İlerleme')} topic={tab === 'lab' ? 'lab' : 'progress'} />
      <Segmented options={tabs()} value={tab} onChange={setTab} />
      {tab === 'body' ? <BodyTab /> : tab === 'lab' ? <LabTab /> : <HistoryTab />}
    </Screen>
  );
}

function BodyTab() {
  const today = useToday();
  const entries = useLive(listBody, []);
  const [metric, setMetric] = useState<BodyMetric>('weight');
  const [editing, setEditing] = useState<string | null>(null);
  if (!entries) return null;
  const available = BODY_METRICS.filter((m) => entries.some((e) => e[m.key] != null));
  const current = available.find((m) => m.key === metric) ?? available[0];
  const points = current ? entries.filter((e) => e[current.key] != null).map((e) => ({ date: e.date, value: e[current.key]! })).reverse() : [];
  return (
    <>
      <Btn kind="primary" icon="plus" label={t('Ölçüm ekle')} onPress={() => setEditing(today)} />
      {current ? (
        <>
          {available.length > 1 && <HScroll>{available.map((m) => <Chip key={m.key} label={m.label} on={m.key === current.key} onPress={() => setMetric(m.key)} />)}</HScroll>}
          <Card><T v="title">{current.label}</T><LineChart key={current.key} points={points} unit={current.unit} /></Card>
        </>
      ) : <Empty text={t('Kilo veya vücut ölçüsü ekledikçe değişimini burada grafik olarak görürsün.')} />}
      {entries.length > 0 && (
        <Section title={t('Kayıtlar')}>
          <Card style={{ gap: 4 }}>
            {entries.map((e, i) => (
              <View key={e.date}>
                {i > 0 && <Divider />}
                <ListRow title={fmtDay(e.date)} sub={[...BODY_METRICS.filter((m) => e[m.key] != null).map((m) => `${m.label} ${fmtNum(e[m.key])} ${m.unit}`), e.notes].filter(Boolean).join(' · ')} onPress={() => setEditing(e.date)} />
              </View>
            ))}
          </Card>
        </Section>
      )}
      {editing && <BodySheet day={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function LabTab() {
  const data = useLive(async (d) => ({ tests: await listTests(d), results: await listResults(d) }), []);
  if (!data) return null;
  const { tests, results } = data;
  return (
    <>
      <Btn kind="primary" icon="file-import-outline" label={t('Raporu içe aktar')} onPress={() => router.push('/import?kind=lab')} />
      <Btn icon="plus" label={t('Elle test ekle')} onPress={() => router.push('/lab/new')} />
      {tests.length > 1 && <Btn icon="compare-horizontal" label={t('Testleri karşılaştır')} onPress={() => router.push('/lab/compare')} />}
      {tests.length === 0 ? <Empty text={t('Tahlil raporunun fotoğrafını veya PDF\'ini ekle; yeni test ekledikçe öncekiyle yan yana gör.')} /> : (
        <Card style={{ gap: 4 }}>
          {tests.map((o, i) => (
            <View key={o.id}>
              {i > 0 && <Divider />}
              <ListRow title={fmtDay(o.date)} sub={[o.lab, t('{0} değer', results.filter((r) => r.test_id === o.id).length)].filter(Boolean).join(' · ')} onPress={() => router.push(`/lab/${o.id}`)} />
            </View>
          ))}
        </Card>
      )}
      <T v="small">{t('Bu arşiv yalnızca kayıt tutar, sonuçları yorumlamaz. Sonuçların için sağlık uzmanına danış.')}</T>
    </>
  );
}

function HistoryTab() {
  const list = useLive((d) => listWorkouts(d), []);
  if (!list) return null;
  if (!list.length) return <Empty text={t('Tamamladığın antrenmanlar burada listelenir.')} />;
  return (
    <Card style={{ gap: 4 }}>
      {list.map((w, i) => (
        <View key={w.id}>
          {i > 0 && <Divider />}
          <ListRow title={w.name} sub={[fmtDay(w.date), w.set_count > 0 && t('{0} set', w.set_count), w.volume > 0 && t('{0} kg toplam', fmtNum(w.volume, 0)), w.cardio_min > 0 && t('{0} dk kardiyo', fmtNum(w.cardio_min, 0))].filter(Boolean).join(' · ')} onPress={() => router.push(`/workout/${w.id}`)} />
        </View>
      ))}
    </Card>
  );
}
