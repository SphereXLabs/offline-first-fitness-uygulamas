import { t } from '@/i18n';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseThumb, hasMedia } from '@/components/ExerciseMedia';
import { ExercisePreview } from '@/components/ExercisePreview';
import { Header, HelpBtn } from '@/components/Help';
import { RestBar } from '@/components/RestBar';
import { Sheet } from '@/components/Sheet';
import { C, FONT, R, TOUCH } from '@/components/theme';
import { Btn, Card, confirm, Empty, Field, Icon, IconBtn, ListRow, notify, Row, Screen, Section, T, Wrap, Chip } from '@/components/ui';
import { getNextDay } from '@/db/repos/programs';
import {
  addSet, deleteWorkout, finishWorkout, getActiveWorkout, getItems, listWorkouts, removeItem, removeSet, setItemNotes, setItemRest, startWorkout, updateSet, type SetPatch, type Workout, type WorkoutItem, type WorkoutSet,
} from '@/db/repos/workouts';
import { fmtClock, fmtShort } from '@/domain/dates';
import { editNum, fmtNum, parseInteger, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { startRest, stopRest } from '@/services/restTimer';

export default function WorkoutTab() {
  const data = useLive(async (d) => {
    const workout = await getActiveWorkout(d);
    return { workout, items: workout ? await getItems(d, workout.id, true) : [] };
  }, []);
  if (!data) return <Screen top>{null}</Screen>;
  return data.workout ? <Active key={data.workout.id} workout={data.workout} items={data.items} /> : <Idle />;
}

function Idle() {
  const db = useDb();
  const next = useLive((d) => getNextDay(d), []);
  const recent = useLive((d) => listWorkouts(d, 5), []);
  return (
    <Screen top>
      <Header title={t('Antrenman')} topic="workout" />
      {next && next.block_count > 0 ? (
        <Card style={{ gap: 14 }}>
          <View><T v="small">{t('Sırada · {0}', next.program_name)}</T><T v="hero">{next.name}</T></View>
          <Btn kind="primary" icon="play" label={t('Başlat')} onPress={() => startWorkout(db, next.id)} />
        </Card>
      ) : (
        <Empty text={t('Sırada hareketi olan bir program günü yok. Programlar\'dan bir gün hazırlayabilir ya da boş başlayıp hareketleri yolda ekleyebilirsin.')} />
      )}
      <Btn icon="plus" label={t('Boş antrenman başlat')} onPress={() => startWorkout(db, null)} />
      <Btn icon="clipboard-text-outline" label={t('Programdan gün seç')} onPress={() => router.navigate('/programs')} />
      {!!recent?.length && (
        <Section title={t('Son antrenmanlar')}>
          <Card>{recent.map((w) => <ListRow key={w.id} title={w.name} sub={t('{0} · {1} set', fmtShort(w.date), w.set_count)} onPress={() => router.push(`/workout/${w.id}`)} />)}</Card>
        </Section>
      )}
    </Screen>
  );
}

function Elapsed({ from }: { from: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <T v="number" color={C.dim}>{fmtClock((now - from) / 1000)}</T>;
}

function Active({ workout, items }: { workout: Workout; items: WorkoutItem[] }) {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const db = useDb();
  const insets = useSafeAreaInsets();
  const [finishing, setFinishing] = useState(false);
  const all = items.flatMap((i) => i.sets);
  const done = all.filter((x) => x.done).length;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <Row style={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 8, justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T v="title" numberOfLines={1}>{workout.name}</T>
          <T v="small">{t('{0} / {1} set tamam', done, all.length)}</T>
        </View>
        <HelpBtn topic="workout" />
        <Elapsed from={workout.started_at} />
      </Row>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 12, gap: 12, paddingBottom: 32 }}>
        {items.length === 0 && <Empty text={t('Henüz hareket yok. İlk hareketini ekleyerek başla.')} />}
        {items.map((i) => <ItemCard key={i.id} item={i} />)}
        <Btn kind={items.length ? 'plain' : 'primary'} icon="plus" label={t('Hareket ekle')} onPress={() => router.push(`/exercises?workoutId=${workout.id}`)} />
        <Btn kind={done > 0 ? 'primary' : 'plain'} icon="flag-checkered" label={t('Antrenmanı bitir')} onPress={() => setFinishing(true)} />
        <Btn kind="danger" label={t('Antrenmanı iptal et')} onPress={() => confirm(t('Antrenman iptal edilsin mi?'), t('Bu antrenmanda girdiğin setler silinir.'), t('İptal et'), () => { stopRest(); void deleteWorkout(db, workout.id); })} />
      </ScrollView>
      <RestBar />
      {finishing && <FinishSheet workout={workout} done={done} total={all.length} onClose={() => setFinishing(false)} />}
    </KeyboardAvoidingView>
  );
}

function FinishSheet({ workout, done, total, onClose }: { workout: Workout; done: number; total: number; onClose: () => void }) {
  const db = useDb();
  const [notes, setNotes] = useState('');
  const finish = async () => {
    onClose();
    stopRest();
    const saved = await finishWorkout(db, workout.id, notes.trim());
    if (saved) router.push(`/workout/${workout.id}`);
    else notify(t('Kaydedilmedi'), t('Tamamlanan set olmadığı için antrenman kaydı oluşturulmadı.'));
  };
  return (
    <Sheet title={t('Antrenmanı bitir')} onClose={onClose} footer={<Btn kind="primary" label={t('Bitir ve kaydet')} onPress={finish} />}>
      <T>{t('{0} set kaydedilecek.{1}', done, total > done ? t(' İşaretlenmeyen {0} set kayda girmez.', total - done) : '')}</T>
      <Field label={t('Antrenman notu')} value={notes} onChangeText={setNotes} placeholder={t('Nasıl geçti?')} multiline />
    </Sheet>
  );
}

const setText = (x: WorkoutSet) => `${x.weight != null ? `${fmtNum(x.weight)} × ` : ''}${x.reps ?? '–'}`;

function ItemCard({ item }: { item: WorkoutItem }) {
  const db = useDb();
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState(false);
  const cardio = item.kind === 'cardio';
  const reps = item.rep_min && item.rep_max && item.rep_min !== item.rep_max ? `${item.rep_min}–${item.rep_max}` : (item.rep_max ?? item.rep_min);
  const goal = [reps && t('Hedef {0} tekrar', reps), item.target_rir != null && `RIR ${item.target_rir}`].filter(Boolean).join(' · ');
  const last = item.previous.length ? t('Geçen: {0}', cardio ? t('{0} dk', fmtNum(item.previous[0].duration_min)) : item.previous.map(setText).join(', ')) : '';
  const complete = item.sets.length > 0 && item.sets.every((x) => x.done);
  return (
    <View style={[s.item, complete && { borderColor: C.green }]}>
      <Row style={{ gap: 8 }}>
        {cardio ? <Icon name="run-fast" color={C.blueText} /> : hasMedia(item.exercise_id) && <ExerciseThumb id={item.exercise_id} title={item.title} onPress={() => setPreview(true)} />}
        <View style={{ flex: 1 }}>
          <T v="title">{item.title}</T>
          {!!goal && <T v="small">{goal}</T>}
          {!!last && <T v="small">{last}</T>}
          {!!item.notes && <T v="small" color={C.text}>{item.notes}</T>}
        </View>
        <IconBtn icon="dots-vertical" label={t('{0} seçenekleri', item.title)} onPress={() => setMenu(true)} />
      </Row>
      <View style={s.head}>
        <View style={{ width: 22 }}><T v="small" style={{ textAlign: 'center' }}>#</T></View>
        {(cardio ? [t('dk'), 'km', t('tempo')] : ['kg', t('tekrar'), 'RIR']).map((h) => <T key={h} v="small" style={s.col}>{h}</T>)}
        <View style={{ width: TOUCH }} />
      </View>
      {item.sets.map((x, n) => <SetRow key={x.id} set={x} index={n} item={item} />)}
      <Btn icon="plus" label={t('Set ekle')} onPress={() => addSet(db, item.id)} />
      {preview && <ExercisePreview id={item.exercise_id} onClose={() => setPreview(false)} />}
      {menu && <ItemSheet item={item} onClose={() => setMenu(false)} />}
    </View>
  );
}

function SetRow({ set, index, item }: { set: WorkoutSet; index: number; item: WorkoutItem }) {
  const db = useDb();
  const cardio = item.kind === 'cardio';
  const repsRef = useRef<ComponentRef<typeof TextInput>>(null);
  const prev = item.previous[index] ?? item.previous.at(-1);
  const [text, setText] = useState({ weight: editNum(set.weight), reps: editNum(set.reps), rir: editNum(set.rir), duration_min: editNum(set.duration_min), distance_km: editNum(set.distance_km), pace: set.pace ?? '' });

  // Her tuşta kaydedilir: uygulama kapanırsa yazılan değer kaybolmaz.
  const change = (key: keyof typeof text) => (value: string) => {
    setText((t) => ({ ...t, [key]: value }));
    const parsed = key === 'pace' ? value.trim() || null : key === 'reps' || key === 'rir' ? parseInteger(value) : parseNum(value);
    void updateSet(db, set.id, { [key]: parsed });
  };

  const toggle = () => {
    if (set.done) return void updateSet(db, set.id, { done: 0 });
    const patch: SetPatch = { done: 1 };
    if (!cardio && parseInteger(text.reps) == null) {
      // Boş bırakılan tekrar, kutuda soluk görünen geçen antrenman değeriyle kabul edilir.
      if (prev?.reps == null) return repsRef.current?.focus();
      patch.reps = prev.reps;
      setText((t) => ({ ...t, reps: String(prev.reps) }));
    }
    void updateSet(db, set.id, patch);
    if (item.rest_seconds > 0) startRest(item.rest_seconds);
  };

  const input = (key: keyof typeof text, label: string, placeholder = '–') => (
    <TextInput
      ref={key === 'reps' ? repsRef : undefined}
      value={text[key]}
      onChangeText={change(key)}
      placeholder={placeholder}
      placeholderTextColor={C.faint}
      selectionColor={C.accent}
      selectTextOnFocus
      keyboardType={key === 'pace' ? 'default' : key === 'reps' || key === 'rir' ? 'number-pad' : 'decimal-pad'}
      accessibilityLabel={t('{0}. set {1}', index + 1, label)}
      style={[s.input, key === 'pace' && { fontSize: 16, fontFamily: undefined }, !!set.done && { backgroundColor: C.greenBg }]}
    />
  );
  return (
    <View style={s.setRow}>
      <Pressable
        onLongPress={() => confirm(t('{0}. set silinsin mi?', index + 1), '', t('Sil'), () => void removeSet(db, set.id))}
        hitSlop={8}
        accessibilityLabel={t('{0}. set. Silmek için basılı tut', index + 1)}
        style={{ width: 22, minHeight: TOUCH, justifyContent: 'center' }}
      >
        <T v="strong" color={C.dim} style={{ textAlign: 'center' }}>{index + 1}</T>
      </Pressable>
      {cardio ? (
        <>{input('duration_min', t('süre'))}{input('distance_km', t('mesafe'))}{input('pace', t('tempo'))}</>
      ) : (
        <>{input('weight', t('ağırlık'), prev?.weight != null ? fmtNum(prev.weight) : '–')}{input('reps', t('tekrar'), prev?.reps != null ? String(prev.reps) : '–')}{input('rir', 'RIR')}</>
      )}
      <Pressable onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: !!set.done }} accessibilityLabel={t('{0}. seti tamamla', index + 1)} style={({ pressed }) => [s.check, !!set.done && { backgroundColor: C.green }, pressed && { opacity: 0.7 }]}>
        <Icon name="check" size={26} color={set.done ? C.bg : C.dim} />
      </Pressable>
    </View>
  );
}

function ItemSheet({ item, onClose }: { item: WorkoutItem; onClose: () => void }) {
  const db = useDb();
  const [notes, setNotes] = useState(item.notes ?? '');
  const lastSet = item.sets.at(-1);
  return (
    <Sheet title={item.title} onClose={onClose} footer={<Btn kind="primary" label={t('Notu kaydet')} onPress={() => { onClose(); void setItemNotes(db, item.id, notes.trim()); }} />}>
      <Field label={t('Not')} value={notes} onChangeText={setNotes} placeholder={t('Örn. son sette form bozuldu, 2 tekrar kala bıraktım')} multiline />
      {item.kind === 'strength' && (
        <>
          <T v="small">{t('Set arası dinlenme')}</T>
          <Wrap>{[0, 60, 90, 120, 180, 240].map((x) => <Chip key={x} label={x ? fmtClock(x) : t('Kapalı')} on={item.rest_seconds === x} onPress={() => setItemRest(db, item.id, x)} />)}</Wrap>
        </>
      )}
      <Btn icon="information-outline" label={t('Hareketin anlatımı')} onPress={() => { onClose(); router.push(`/exercise/${encodeURIComponent(item.exercise_id)}`); }} />
      {item.sets.length > 1 && lastSet && <Btn icon="minus" label={t('Son seti sil')} onPress={() => { onClose(); void removeSet(db, lastSet.id); }} />}
      <Btn kind="danger" icon="trash-can-outline" label={t('Hareketi çıkar')} onPress={() => confirm(t('Hareket çıkarılsın mı?'), t('Bu antrenmandaki setleri de silinir.'), t('Çıkar'), () => { onClose(); void removeItem(db, item.id); })} />
    </Sheet>
  );
}

const s = StyleSheet.create({
  item: { backgroundColor: C.surface, borderRadius: R.card, padding: 12, gap: 8, borderWidth: 1, borderColor: C.surface },
  head: { flexDirection: 'row', gap: 8 },
  col: { flex: 1, textAlign: 'center' },
  setRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, height: TOUCH + 2, borderRadius: R.control, backgroundColor: C.raised, color: C.text, textAlign: 'center', fontFamily: FONT.semi, fontSize: 24, paddingVertical: 0, paddingHorizontal: 2 },
  check: { width: TOUCH, height: TOUCH + 2, borderRadius: R.control, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
});
