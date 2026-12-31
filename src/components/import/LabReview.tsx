import { useState } from 'react';
import { View } from 'react-native';
import { C } from '@/components/theme';
import { Btn, Card, Divider, Field, IconBtn, NumField, Row, Section, T } from '@/components/ui';
import { importTest } from '@/db/repos/progress';
import { dayToInput, parseDay } from '@/domain/dates';
import { markerLabel } from '@/domain/markers';
import { editNum, parseNum } from '@/domain/text';
import { useDb } from '@/hooks/db';
import { t } from '@/i18n';
import { parseLab } from '@/import/lab';

export function LabReview({ text, onSaved }: { text: string; onSaved: (title: string, href: string) => Promise<void> }) {
  const db = useDb();
  const [read] = useState(() => parseLab(text)); // üst bileşen metin değişince key ile yeniler
  const [date, setDate] = useState(read.date ? dayToInput(read.date) : '');
  const [lab, setLab] = useState(read.lab ?? '');
  const [rows, setRows] = useState(() => read.rows.map((r) => ({ ...r, text: editNum(r.value) })));
  const [saving, setSaving] = useState(false);
  if (!read.rows.length) return <T color={C.dim}>{t('Bu metinde bildiğim bir tahlil değeri bulamadım. "Ferritin 38,5 ng/mL" gibi yazıp yeniden dene ya da değerleri elle gir.')}</T>;
  const day = parseDay(date);
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const bad = rows.some((r) => parseNum(r.text) == null);
  const save = async () => {
    setSaving(true);
    try {
      const id = await importTest(db, { date: day!, lab: lab.trim() || null, notes: null }, rows.map((r) => ({ name: r.name, value: parseNum(r.text)!, unit: r.unit.trim(), ref: r.ref })));
      await onSaved([t('Kan testi'), date].join(' '), `/lab/${id}`);
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Card style={{ gap: 6 }}>
        <T v="title">{t('{0} değer okundu', rows.length)}</T>
        <T color={C.dim}>{t('Her değeri raporundaki satırla karşılaştır; virgül ve birimlere dikkat et.')}</T>
      </Card>
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label={t('Tarih')} value={date} onChangeText={setDate} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} error={day ? null : date.trim() ? t('GG.AA.YYYY') : t('Raporda bulunamadı; yaz')} />
        <Field label={t('Laboratuvar')} value={lab} onChangeText={setLab} style={{ flex: 1 }} />
      </Row>
      <Card style={{ gap: 10 }}>
        {rows.map((r, i) => (
          <View key={r.name} style={{ gap: 4 }}>
            {i > 0 && <Divider />}
            <Row style={{ alignItems: 'flex-end', gap: 8, paddingTop: 4 }}>
              <NumField label={markerLabel(r.name)} value={r.text} onChangeText={(v) => set(i, { text: v })} style={{ flex: 1.3 }} error={parseNum(r.text) == null ? t('Sayı gir') : null} />
              <Field label={t('Birim')} accessibilityLabel={t('{0} birimi', markerLabel(r.name))} value={r.unit} onChangeText={(v) => set(i, { unit: v })} autoCapitalize="none" autoCorrect={false} style={{ flex: 1 }} />
              <IconBtn icon="close" label={t('{0} çıkar', markerLabel(r.name))} onPress={() => setRows(rows.filter((_, j) => j !== i))} />
            </Row>
            <T v="small">{t('Raporda: {0}', r.line.replace(/\t+/g, '  '))}</T>
            {r.unitGuessed && <T v="small" color={C.accent}>{t('Birim okunamadı; yaygın olanı yazdım, raporundan kontrol et.')}</T>}
          </View>
        ))}
      </Card>
      {read.ignored.length > 0 && <Section title={t('Atlanan satırlar')}><T v="small">{read.ignored.join('\n').replace(/\t/g, '  ')}</T></Section>}
      <T v="small">{t('Listede olmayan bir değer varsa kaydettikten sonra elle ekleyebilirsin. Uygulama sonuçları yorumlamaz.')}</T>
      <Btn kind="primary" icon="check" label={t('Kabul et ve kaydet')} disabled={saving || !day || bad || !rows.length} onPress={save} />
    </>
  );
}
