import { t } from '@/i18n';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '@/components/Sheet';
import { Btn, confirm, Empty, Field, NumField, notify, Row, Screen, Section, T } from '@/components/ui';
import { addMarker, deleteTest, listMarkers, listResults, listTests, saveTest, type LabMarker, type LabResult, type LabTest } from '@/db/repos/progress';
import { dayToInput, parseDay, today } from '@/domain/dates';
import { markerLabel } from '@/domain/markers';
import { editNum, fold, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';

export default function LabScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const testId = id === 'new' ? null : Number(id);
  const data = useLive(async (d) => {
    const [markers, tests, results] = await Promise.all([listMarkers(d), listTests(d), listResults(d)]);
    return { markers, test: tests.find((t) => t.id === testId) ?? null, results: results.filter((r) => r.test_id === testId) };
  }, [testId]);
  if (!data) return <Screen>{null}</Screen>;
  if (testId != null && !data.test) return <Screen><Empty text={t('Bu test silinmiş.')} /></Screen>;
  return <Form {...data} />;
}

function Form({ markers, test, results }: { markers: LabMarker[]; test: LabTest | null; results: LabResult[] }) {
  const db = useDb();
  const [date, setDate] = useState(dayToInput(test?.date ?? today()));
  const [lab, setLab] = useState(test?.lab ?? '');
  const [notes, setNotes] = useState(test?.notes ?? '');
  const [values, setValues] = useState<Record<number, string>>(() => Object.fromEntries(results.map((r) => [r.marker_id, editNum(r.value)])));
  const [units, setUnits] = useState<Record<number, string>>(() => Object.fromEntries(results.map((r) => [r.marker_id, r.unit])));
  const [adding, setAdding] = useState(false);
  const parsed = parseDay(date);
  const refOf = (id: number) => results.find((r) => r.marker_id === id)?.ref ?? null;
  // Bu testte dolu olanlar üstte
  const [first] = useState(() => new Set(results.map((r) => r.marker_id)));
  const ordered = [...markers.filter((m) => first.has(m.id)), ...markers.filter((m) => !first.has(m.id))];
  const filled = markers.filter((m) => values[m.id]?.trim());
  const invalid = filled.filter((m) => parseNum(values[m.id]) == null).map((m) => m.id);

  const save = async () => {
    await saveTest(db, test?.id ?? null, { date: parsed!, lab: lab.trim() || null, notes: notes.trim() || null },
      filled.map((m) => ({ marker_id: m.id, value: parseNum(values[m.id])!, unit: (units[m.id] ?? m.unit).trim(), ref: refOf(m.id) })));
    router.back();
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: test ? t('Testi düzenle') : t('Yeni kan testi') }} />
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label={t('Tarih')} value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} error={parsed ? null : t('GG.AA.YYYY')} />
        <Field label={t('Laboratuvar')} value={lab} onChangeText={setLab} style={{ flex: 1 }} />
      </Row>
      <Section title={t('Değerler')} action={{ label: t('Değer türü ekle'), onPress: () => setAdding(true) }}>
        <T v="small">{t('Yalnızca raporunda olanları doldur. Birim farklıysa raporundakiyle değiştir.')}</T>
        {ordered.map((m) => (
          <View key={m.id} style={{ gap: 4 }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <NumField label={markerLabel(m.name)} value={values[m.id] ?? ''} onChangeText={(v) => setValues({ ...values, [m.id]: v })} error={invalid.includes(m.id) ? t('Sayı gir') : null} style={{ flex: 2 }} />
            <Field label={t('Birim')} accessibilityLabel={t('{0} birimi', markerLabel(m.name))} value={units[m.id] ?? m.unit} onChangeText={(v) => setUnits({ ...units, [m.id]: v })} autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} />
          </Row>
          {refOf(m.id) && <T v="small">{t('Raporun aralığı: {0}', refOf(m.id))}</T>}
          </View>
        ))}
      </Section>
      <Field label={t('Not')} value={notes} onChangeText={setNotes} multiline />
      <Btn kind="primary" label={t('Kaydet')} disabled={!parsed || !filled.length || invalid.length > 0} onPress={save} />
      {test && <Btn kind="danger" label={t('Testi sil')} onPress={() => confirm(t('Test silinsin mi?'), t('Bu tarihteki tüm değerler silinir.'), t('Sil'), () => { router.back(); void deleteTest(db, test.id); })} />}
      {adding && <MarkerSheet markers={markers} onClose={() => setAdding(false)} />}
    </Screen>
  );
}

function MarkerSheet({ markers, onClose }: { markers: LabMarker[]; onClose: () => void }) {
  const db = useDb();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const exists = markers.some((m) => fold(m.name) === fold(name));
  const save = () => {
    onClose();
    addMarker(db, name.trim(), unit.trim()).catch(() => notify(t('Eklenemedi'), t('Bu adla bir değer zaten var.')));
  };
  return (
    <Sheet title={t('Değer türü ekle')} onClose={onClose} footer={<Btn kind="primary" label={t('Ekle')} disabled={!name.trim() || exists} onPress={save} />}>
      <Field label={t('Ad')} value={name} onChangeText={setName} placeholder={t('Örn. Folat')} error={exists ? t('Bu değer zaten listede') : null} />
      <Field label={t('Birim')} value={unit} onChangeText={setUnit} placeholder={t('Örn. ng/mL')} autoCapitalize="none" />
    </Sheet>
  );
}
