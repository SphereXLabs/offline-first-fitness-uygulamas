import { t } from '@/i18n';
import { useState } from 'react';
import { View } from 'react-native';
import { deleteBody, listBody, saveBody, type BodyEntry } from '@/db/repos/progress';
import { dayToInput, parseDay } from '@/domain/dates';
import { BODY_METRICS, type BodyMetric } from '@/domain/labels';
import { editNum, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { Sheet } from './Sheet';
import { Btn, Field, NumField, confirm } from './ui';

/** Verilen günün kaydını açar; o gün kayıt varsa üstüne ekler (kilo sabah, ölçü akşam girilebilir). */
export function BodySheet({ day, onClose }: { day: string; onClose: () => void }) {
  const entries = useLive(listBody, []);
  if (!entries) return null;
  return <Form day={day} entry={entries.find((e) => e.date === day) ?? null} entries={entries} onClose={onClose} />;
}

function Form({ day, entry, entries, onClose }: { day: string; entry: BodyEntry | null; entries: BodyEntry[]; onClose: () => void }) {
  const db = useDb();
  const [date, setDate] = useState(dayToInput(day));
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const [values, setValues] = useState(() => Object.fromEntries(BODY_METRICS.map((m) => [m.key, editNum(entry?.[m.key])])) as Record<BodyMetric, string>);
  const parsed = parseDay(date);
  const invalid = BODY_METRICS.filter((m) => values[m.key].trim() && parseNum(values[m.key]) == null).map((m) => m.key);
  const empty = BODY_METRICS.every((m) => !values[m.key].trim());

  const save = async () => {
    if (!parsed) return;
    const next = { date: parsed, notes: notes.trim() || null } as BodyEntry;
    // Tarih, dolu başka bir güne taşınıyorsa orada olup burada boş bırakılan alanlar kaybolmasın.
    const existing = parsed !== day ? entries.find((e) => e.date === parsed) : undefined;
    for (const m of BODY_METRICS) next[m.key] = parseNum(values[m.key]) ?? existing?.[m.key] ?? null;
    next.notes ??= existing?.notes ?? null;
    await saveBody(db, next, entry?.date ?? null);
    onClose();
  };

  return (
    <Sheet
      title={entry ? t('Ölçümü düzenle') : t('Ölçüm ekle')}
      onClose={onClose}
      footer={
        <>
          <Btn kind="primary" label={t('Kaydet')} disabled={!parsed || empty || invalid.length > 0} onPress={save} />
          {entry && <Btn kind="danger" label={t('Kaydı sil')} onPress={() => confirm(t('Kayıt silinsin mi?'), t('Bu tarihteki tüm ölçüler silinir.'), t('Sil'), () => { onClose(); void deleteBody(db, entry.date); })} />}
        </>
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {BODY_METRICS.map((m) => (
          <NumField key={m.key} label={`${m.label} (${m.unit})`} value={values[m.key]} autoFocus={m.key === 'weight' && !entry} onChangeText={(v) => setValues({ ...values, [m.key]: v })} error={invalid.includes(m.key) ? t('Sayı gir') : null} style={{ flexBasis: '45%', flexGrow: 1 }} />
        ))}
      </View>
      <Field label={t('Tarih')} value={date} onChangeText={setDate} placeholder={t('GG.AA.YYYY')} keyboardType="numbers-and-punctuation" error={parsed ? null : t('GG.AA.YYYY biçiminde geçerli bir tarih gir')} />
      <Field label={t('Not')} value={notes} onChangeText={setNotes} />
    </Sheet>
  );
}
