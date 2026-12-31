import { t } from '@/i18n';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { LineChart } from '@/components/LineChart';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Card, Chip, Divider, Empty, HScroll, Icon, ListRow, Row, Screen, T } from '@/components/ui';
import { compareTests, listMarkers, listResults, listTests, type LabMarker, type LabResult, type LabTest } from '@/db/repos/progress';
import { fmtDay, fmtShort } from '@/domain/dates';
import { markerLabel } from '@/domain/markers';
import { fmtNum } from '@/domain/text';
import { useLive } from '@/hooks/db';

const signed = (n: number) => (n > 0 ? `+${fmtNum(n)}` : n < 0 ? `−${fmtNum(-n)}` : '0');
const label = (t: LabTest) => `${fmtShort(t.date)} ${t.date.slice(0, 4)}`;

export default function Compare() {
  const data = useLive(async (d) => {
    const [tests, markers, results] = await Promise.all([listTests(d), listMarkers(d), listResults(d)]);
    return { tests, markers, results };
  }, []);
  const [olderId, setOlderId] = useState<number>();
  const [newerId, setNewerId] = useState<number>();
  const [history, setHistory] = useState<LabMarker | null>(null);
  if (!data) return <Screen>{null}</Screen>;
  const { tests, markers, results } = data;
  if (tests.length < 2) return <Screen><Empty text={t('Karşılaştırma için en az iki test kaydı gerekir.')} /></Screen>;
  const newer = tests.find((t) => t.id === newerId) ?? tests[0];
  const older = tests.find((t) => t.id === olderId && t.id !== newer.id) ?? tests[tests.indexOf(newer) + 1] ?? tests.find((t) => t.id !== newer.id)!;
  const rows = compareTests(markers, results, older.id, newer.id);
  const cell = { flex: 1, textAlign: 'right' } as const;
  return (
    <Screen>
      <T v="small">{t('Önceki test')}</T>
      <HScroll>{tests.filter((t) => t.id !== newer.id).map((t) => <Chip key={t.id} label={label(t)} on={t.id === older.id} onPress={() => setOlderId(t.id)} />)}</HScroll>
      <T v="small">{t('Karşılaştırılan test')}</T>
      <HScroll>{tests.map((t) => <Chip key={t.id} label={label(t)} on={t.id === newer.id} onPress={() => setNewerId(t.id)} />)}</HScroll>
      <Card style={{ gap: 4 }}>
        <Row>
          <T v="small" style={{ flex: 1.5 }}>{t('Değer')}</T>
          <T v="small" style={cell}>{fmtShort(older.date)}</T>
          <T v="small" style={cell}>{fmtShort(newer.date)}</T>
          <T v="small" style={cell}>{t('Fark')}</T>
        </Row>
        {rows.map((r) => (
          <View key={r.marker.id}>
            <Divider />
            <Pressable onPress={() => setHistory(r.marker)} accessibilityRole="button" accessibilityHint={t('Tüm geçmişi açar')} style={({ pressed }) => ({ paddingVertical: 10, opacity: pressed ? 0.6 : 1 })}>
              <Row>
                <View style={{ flex: 1.5 }}><T v="strong">{markerLabel(r.marker.name)}</T><T v="small">{r.newer?.unit ?? r.older?.unit}</T></View>
                <T v="number" color={C.dim} style={cell}>{r.older ? fmtNum(r.older.value) : '–'}</T>
                <T v="number" style={cell}>{r.newer ? fmtNum(r.newer.value) : '–'}</T>
                <T v="number" style={cell}>{r.delta != null ? signed(r.delta) : '–'}</T>
              </Row>
              {r.unitMismatch && <T v="small"><Icon name="alert-circle-outline" size={14} color={C.dim} />{' '}{t('Birimler farklı ({0} → {1}); fark hesaplanmadı.', r.older!.unit, r.newer!.unit)}</T>}
            </Pressable>
          </View>
        ))}
      </Card>
      <T v="small">{t('Fark yalnızca iki sayı arasındaki değişimdir; iyi veya kötü anlamına gelmez. Bir değere dokunarak geçmişini görebilirsin.')}</T>
      {history && <History marker={history} tests={tests} results={results} onClose={() => setHistory(null)} />}
    </Screen>
  );
}

function History({ marker, tests, results, onClose }: { marker: LabMarker; tests: LabTest[]; results: LabResult[]; onClose: () => void }) {
  const list = tests.flatMap((t) => results.filter((r) => r.test_id === t.id && r.marker_id === marker.id).map((r) => ({ test: t, ...r })));
  const unit = list[0]?.unit ?? '';
  // Farklı birimler aynı eksene konmaz; grafik en son birimle sınırlı, liste hepsini gösterir.
  const points = list.filter((r) => r.unit === unit).map((r) => ({ date: r.test.date, value: r.value })).reverse();
  return (
    <Sheet title={markerLabel(marker.name)} onClose={onClose}>
      {points.length > 0 && <LineChart points={points} unit={unit} />}
      <View>{list.map((r) => <ListRow key={r.test_id} title={fmtDay(r.test.date)} sub={[r.test.lab, r.ref && t('Raporun aralığı: {0}', r.ref)].filter(Boolean).join(' · ') || undefined} right={<T v="strong">{fmtNum(r.value)} {r.unit}</T>} />)}</View>
    </Sheet>
  );
}
