import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ExercisePreview } from '@/components/ExercisePreview';
import { ExerciseThumb, hasMedia } from '@/components/ExerciseMedia';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Btn, Card, Chip, Divider, Field, Icon, IconBtn, ListRow, NumField, Row, Section, T, WeekdayPicker, Wrap } from '@/components/ui';
import { listExerciseNames, searchExercises } from '@/db/repos/exercises';
import { importProgram } from '@/db/repos/programs';
import { blockSummary } from '@/domain/blockSummary';
import { buildMatchIndex } from '@/domain/exerciseMatch';
import { editNum, parseInteger, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { isCardio, parseWorkout, type ParsedDay, type ParsedExercise } from '@/import/workout';

/** Haftalık gün sayısına göre dengeli dağılım (0 = Pzt). */
const SPREAD = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]];

const summary = (x: ParsedExercise) =>
  blockSummary({ kind: x.kind, duration_min: x.minutes, pace: x.pace, sets: x.sets, rep_min: x.repMin, rep_max: x.repMax, target_weight: x.weight, target_rir: x.rir, rest_seconds: x.rest ?? 90 });

export function WorkoutReview({ text, onSaved }: { text: string; onSaved: (title: string, href: string) => Promise<void> }) {
  const db = useDb();
  const names = useLive(listExerciseNames, []);
  const [days, setDays] = useState<ParsedDay[] | null>(null);
  const [ignored, setIgnored] = useState<string[]>([]);
  const [name, setName] = useState(t('İçe aktarılan program'));
  const [editing, setEditing] = useState<[number, number] | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const ready = !!names;
  useEffect(() => {
    if (!names) return;
    const r = parseWorkout(text, buildMatchIndex(names), (n) => t('{0}. Gün', n));
    setDays(r.days);
    setIgnored(r.ignored);
    // Metin değişince yeniden okunur; kütüphane tazelenmesi düzeltmeleri silmez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, ready]);
  if (!names || !days) return null;
  const title = (id: string) => names.find((n) => n.id === id)?.title ?? id;
  const setDay = (i: number, patch: Partial<ParsedDay>) => setDays(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const setItem = (i: number, k: number, item: ParsedExercise | null) => setDay(i, { items: item ? days[i].items.map((x, j) => (j === k ? item : x)) : days[i].items.filter((_, j) => j !== k) });
  const total = days.reduce((n, d) => n + d.items.length, 0);
  const check = days.flatMap((d) => d.items).filter((x) => !x.sure || !x.exerciseId || x.guessed).length;

  if (!total) return <T color={C.dim}>{t('Bu metinde hareket bulamadım. Her hareketi ayrı satıra, "Bench press 4x8" gibi yazıp yeniden dene.')}</T>;

  const save = async () => {
    setSaving(true);
    try {
      const id = await importProgram(db, name.trim() || t('İçe aktarılan program'), days.filter((d) => d.items.length).map((d) => ({
        name: d.name, weekdays: d.weekdays,
        blocks: d.items.map((x) => ({
          exerciseId: x.exerciseId, name: x.raw, kind: x.kind, phase: x.phase, sets: x.sets, rep_min: x.repMin, rep_max: x.repMax, target_rir: x.rir, target_weight: x.weight,
          rest_seconds: x.kind === 'cardio' ? 0 : (x.rest ?? 90), duration_min: x.minutes, pace: x.pace, notes: x.notes,
        })),
      })), true);
      await onSaved(name.trim(), `/program/${id}`);
    } finally {
      setSaving(false);
    }
  };
  const edited = editing && days[editing[0]]?.items[editing[1]];
  return (
    <>
      <Card style={{ gap: 6 }}>
        <T v="title">{t('{0} gün, {1} hareket okundu', days.length, total)}</T>
        <T color={C.dim}>{check ? t('{0} satırdan emin değilim; soru işaretli olanlara dokunup kontrol et.', check) : t('Hepsi tanındı. Yine de listenle bir karşılaştır.')}</T>
      </Card>
      <Field label={t('Program adı')} value={name} onChangeText={setName} selectTextOnFocus />
      {days.length <= 7 && days.every((d) => !d.weekdays.length) && (
        <Card style={{ gap: 10 }}>
          <T>{t('Listende haftanın günleri yazmıyor. Dağıtırsan ana ekran her gün o günün antrenmanını gösterir; dağıtmazsan günler sırayla döner.')}</T>
          <Btn icon="calendar-week" label={t('Haftaya dağıt')} onPress={() => setDays(days.map((d, i) => ({ ...d, weekdays: [SPREAD[days.length][i]] })))} />
        </Card>
      )}
      {days.map((d, i) => (
        <Card key={i} style={{ gap: 8 }}>
          <Row style={{ alignItems: 'flex-end', gap: 4 }}>
            <Field label={t('{0}. gün adı', i + 1)} value={d.name} onChangeText={(v) => setDay(i, { name: v })} style={{ flex: 1 }} />
            <IconBtn icon="trash-can-outline" label={t('{0} çıkar', d.name)} onPress={() => setDays(days.filter((_, j) => j !== i))} />
          </Row>
          <WeekdayPicker value={d.weekdays} onChange={(weekdays) => setDay(i, { weekdays })} />
          {d.items.map((x, k) => {
            const doubt = !x.sure || !x.exerciseId || x.guessed;
            return (
              <View key={k}>
                {k > 0 && <Divider />}
                <Row style={{ gap: 10, paddingVertical: 4 }}>
                  <ExerciseThumb id={x.exerciseId ?? ''} title={x.raw} onPress={x.exerciseId && hasMedia(x.exerciseId) ? () => setPreview(x.exerciseId) : undefined} />
                  <View style={{ flex: 1 }}>
                    <ListRow
                      title={x.exerciseId ? title(x.exerciseId) : x.raw}
                      sub={[summary(x), !x.exerciseId ? t('Kütüphanede yok; kendi hareketin olarak eklenir') : !x.sure ? t('Listede: {0}', x.raw) : '', x.guessed ? t('Set/tekrar yazmıyordu') : '', x.notes].filter(Boolean).join('\n')}
                      onPress={() => setEditing([i, k])}
                      right={<Icon name={doubt ? 'help-circle' : 'pencil-outline'} color={doubt ? C.accent : C.faint} size={20} />}
                    />
                  </View>
                </Row>
              </View>
            );
          })}
        </Card>
      ))}
      {ignored.length > 0 && (
        <Section title={t('Atlanan satırlar')}><T v="small">{ignored.join('\n').replace(/\t/g, '  ')}</T></Section>
      )}
      <Btn kind="primary" icon="check" label={t('Kabul et ve kaydet')} disabled={saving} onPress={save} />
      {editing && edited && (
        <ItemEditor item={edited} title={title} onClose={() => setEditing(null)} onSave={(x) => setItem(editing[0], editing[1], x)} />
      )}
      {preview && <ExercisePreview id={preview} onClose={() => setPreview(null)} />}
    </>
  );
}

function ItemEditor({ item, title, onSave, onClose }: { item: ParsedExercise; title: (id: string) => string; onSave: (x: ParsedExercise | null) => void; onClose: () => void }) {
  const [x, setX] = useState(item);
  const [query, setQuery] = useState('');
  const found = useLive((d) => (query.trim() ? searchExercises(d, { query }, 8) : Promise.resolve([])), [query]);
  const [f, setF] = useState({ sets: String(item.sets), min: editNum(item.repMin), max: editNum(item.repMax), kg: editNum(item.weight), rir: editNum(item.rir), rest: editNum(item.rest ?? 90), minutes: editNum(item.minutes), pace: item.pace ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const choose = (id: string | null) => { setX({ ...x, exerciseId: id, sure: true, kind: id ? (isCardio(id) ? 'cardio' : 'strength') : x.kind }); setQuery(''); };
  const save = () => {
    const [a, z] = [parseInteger(f.min), parseInteger(f.max)];
    onSave({
      ...x, sure: true, guessed: false, sets: Math.min(20, Math.max(1, parseInteger(f.sets) ?? 1)),
      repMin: a != null && z != null ? Math.min(a, z) : (a ?? z), repMax: a != null && z != null ? Math.max(a, z) : (z ?? a),
      weight: parseNum(f.kg), rir: parseInteger(f.rir), rest: parseInteger(f.rest), minutes: parseNum(f.minutes), pace: f.pace.trim() || null,
    });
    onClose();
  };
  return (
    <Sheet title={x.raw} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={t('Tamam')} onPress={save} />
        <Btn kind="danger" label={t('Listeden çıkar')} onPress={() => { onSave(null); onClose(); }} />
      </>
    }>
      <T v="small">{t('Kütüphanedeki karşılığı')}</T>
      <Wrap>
        {[...new Set([x.exerciseId, ...item.options].filter((o): o is string => !!o))].map((id) => <Chip key={id} label={title(id)} on={x.exerciseId === id} onPress={() => choose(id)} />)}
        <Chip icon="plus" label={t('Kendi hareketim')} on={!x.exerciseId} onPress={() => choose(null)} />
      </Wrap>
      <Field label={t('Başka hareket ara')} value={query} onChangeText={setQuery} autoCorrect={false} />
      {!!found?.length && <View>{found.map((e) => <ListRow key={e.id} title={e.title} sub={e.nameTr && e.nameTr !== e.name ? e.name : undefined} onPress={() => choose(e.id)} right={<Icon name="check" color={C.faint} />} />)}</View>}
      {x.kind === 'cardio' ? (
        <Row><NumField label={t('Süre (dk)')} value={f.minutes} onChangeText={set('minutes')} /><Field label={t('Tempo')} value={f.pace} onChangeText={set('pace')} style={{ flex: 2 }} /></Row>
      ) : (
        <>
          <Row><NumField label={t('Set')} value={f.sets} onChangeText={set('sets')} /><NumField label={t('En az tekrar')} value={f.min} onChangeText={set('min')} /><NumField label={t('En çok')} value={f.max} onChangeText={set('max')} /></Row>
          <Row><NumField label={t('Hedef kg')} value={f.kg} onChangeText={set('kg')} placeholder={t('Son')} /><NumField label={t('Hedef RIR')} value={f.rir} onChangeText={set('rir')} /><NumField label={t('Dinlenme (sn)')} value={f.rest} onChangeText={set('rest')} /></Row>
        </>
      )}
    </Sheet>
  );
}
