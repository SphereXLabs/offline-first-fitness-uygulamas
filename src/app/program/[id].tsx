import { t } from '@/i18n';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ExerciseThumb, hasMedia } from '@/components/ExerciseMedia';
import { ExercisePreview } from '@/components/ExercisePreview';
import { PlaceTags } from '@/components/PlaceTags';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Btn, Card, Chip, confirm, Divider, Empty, Field, HScroll, IconBtn, ListRow, notify, NumField, Row, Screen, T, WeekdayPicker, Wrap } from '@/components/ui';
import {
  activateProgram, addBlock, addDay, deleteBlock, deleteDay, deleteProgram, getProgram, listBlocks, listDays, moveBlock, renameDay, renameProgram, setDayWeekdays, updateBlock, weekdayList, type Block,
} from '@/db/repos/programs';
import { getActiveWorkout, startWorkout } from '@/db/repos/workouts';
import { blockSummary } from '@/domain/blockSummary';
import { weekdayName, weekdayShort } from '@/domain/dates';
import { PHASES, QUICK_CARDIO, type Phase } from '@/domain/labels';
import { editNum, parseInteger, parseNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';

type Open = { type: 'block'; block: Block } | { type: 'cardio' | 'day' | 'addDay' | 'program' } | null;

export default function ProgramScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const db = useDb();
  const [dayId, setDayId] = useState<number>();
  const [open, setOpen] = useState<Open>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const close = () => setOpen(null);
  const data = useLive(async (d) => {
    const [program, days, blocks] = await Promise.all([getProgram(d, id), listDays(d, id), listBlocks(d, id)]);
    return { program, days, blocks };
  }, [id]);
  if (!data?.program) return <Screen>{data && <Empty text={t('Bu program silinmiş.')} />}</Screen>;
  const { program, days } = data;
  const day = days.find((d) => d.id === dayId) ?? days[0];
  const blocks = data.blocks.filter((b) => b.day_id === day?.id);

  const start = async () => {
    const active = await getActiveWorkout(db);
    if (active) notify(t('Devam eden antrenman var'), t('Önce "{0}" antrenmanını bitir.', active.name));
    else await startWorkout(db, day.id);
    router.navigate('/workout');
  };

  return (
    <Screen footer={blocks.length > 0 && <Btn kind="primary" icon="play" label={t('{0} antrenmanını başlat', day.name)} onPress={start} />}>
      <Stack.Screen options={{ title: program.name, headerRight: () => <IconBtn icon="dots-vertical" label={t('Program ayarları')} onPress={() => setOpen({ type: 'program' })} /> }} />
      {!program.is_active && <Btn icon="check-circle-outline" label={t('Aktif program yap')} onPress={() => activateProgram(db, id)} />}
      <HScroll>
        {days.map((d) => <Chip key={d.id} label={d.weekdays ? `${weekdayList(d.weekdays).map(weekdayShort).join(' ')} · ${d.name}` : d.name} on={d.id === day?.id} onPress={() => setDayId(d.id)} />)}
        <Chip icon="plus" label={t('Gün')} onPress={() => setOpen({ type: 'addDay' })} />
      </HScroll>
      {!day && <Empty text={t('Bu programda gün kalmadı. Yukarıdan yeni bir gün ekle.')} />}
      {day && (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><T v="title">{day.name}</T><T v="small">{day.weekdays ? weekdayList(day.weekdays).map(weekdayName).join(', ') : t('Sırayla döner')}</T></View>
            <IconBtn icon="pencil-outline" label={t('Günü düzenle')} onPress={() => setOpen({ type: 'day' })} />
          </Row>
          {blocks.length === 0 && <Empty text={t('Bu gün boş. Hareket veya kardiyo ekleyerek başla.')} />}
          {PHASES.map((p) => {
            const list = blocks.filter((b) => b.phase === p.value);
            if (!list.length) return null;
            return (
              <Card key={p.value} style={{ gap: 4 }}>
                <T v="small">{p.label}</T>
                {list.map((b, i) => (
                  <View key={b.id}>
                    {i > 0 && <Divider />}
                    <Row style={{ gap: 10 }}>
                    {hasMedia(b.exercise_id) && <ExerciseThumb id={b.exercise_id} title={b.title} onPress={() => setPreview(b.exercise_id)} />}
                    <View style={{ flex: 1 }}><ListRow title={b.title} sub={blockSummary(b)} icon={b.kind === 'cardio' ? 'run-fast' : undefined} iconColor={C.blueText} right={<PlaceTags home={!!b.at_home} gym={!!b.at_gym} />} onPress={() => setOpen({ type: 'block', block: b })} /></View>
                    </Row>
                  </View>
                ))}
              </Card>
            );
          })}
          <Btn kind={blocks.length ? 'plain' : 'primary'} icon="plus" label={t('Hareket ekle')} onPress={() => router.push(`/exercises?dayId=${day.id}`)} />
          <Btn icon="run-fast" label={t('Kardiyo / ısınma ekle')} onPress={() => setOpen({ type: 'cardio' })} />
        </>
      )}

      {preview && <ExercisePreview id={preview} onClose={() => setPreview(null)} />}
      {open?.type === 'block' && <BlockSheet block={open.block} onClose={close} />}
      {open?.type === 'cardio' && day && <CardioSheet dayId={day.id} onClose={close} />}
      {open?.type === 'addDay' && <NameSheet title={t('Gün ekle')} initial={t('{0}. Gün', days.length + 1)} onClose={close} onSave={async (n) => setDayId((await addDay(db, id, n)).lastInsertRowId)} />}
      {open?.type === 'day' && day && (
        <NameSheet title={t('Günü düzenle')} initial={day.name} weekdays={weekdayList(day.weekdays)} onClose={close} onSave={async (n, w) => { await renameDay(db, day.id, n); await setDayWeekdays(db, day.id, w); }}
          danger={{ label: t('Günü sil'), message: t('Gün ve içindeki hareketler programdan silinir. Yapılmış antrenman kayıtların kalır.'), run: () => deleteDay(db, day.id) }} />
      )}
      {open?.type === 'program' && (
        <NameSheet title={t('Programı düzenle')} initial={program.name} onClose={close} onSave={(n) => renameProgram(db, id, n)}
          danger={{ label: t('Programı sil'), message: t('Program silinir. Yapılmış antrenman kayıtların kalır.'), run: async () => { router.back(); await deleteProgram(db, id); } }} />
      )}
    </Screen>
  );
}

function NameSheet({ title, initial, weekdays, onSave, onClose, danger }: { title: string; initial: string; weekdays?: number[]; onSave: (name: string, weekdays: number[]) => Promise<unknown> | void; onClose: () => void; danger?: { label: string; message: string; run: () => Promise<unknown> } }) {
  const [name, setName] = useState(initial);
  const [days, setDays] = useState(weekdays ?? []);
  return (
    <Sheet title={title} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={t('Kaydet')} disabled={!name.trim()} onPress={() => { onClose(); void onSave(name.trim(), days); }} />
        {danger && <Btn kind="danger" label={danger.label} onPress={() => confirm(t('{0} silinsin mi?', initial), danger.message, t('Sil'), () => { onClose(); void danger.run(); })} />}
      </>
    }>
      <Field label={t('Ad')} value={name} onChangeText={setName} selectTextOnFocus />
      {weekdays && (
        <>
          <T v="small">{t('Hangi günler yapılsın? Boş bırakırsan günler sırayla döner.')}</T>
          <WeekdayPicker value={days} onChange={setDays} />
        </>
      )}
    </Sheet>
  );
}

function CardioSheet({ dayId, onClose }: { dayId: number; onClose: () => void }) {
  const db = useDb();
  const [exercise, setExercise] = useState<string>(QUICK_CARDIO[0].id);
  const [phase, setPhase] = useState<Phase>('warmup');
  const [minutes, setMinutes] = useState('10');
  const [pace, setPace] = useState('');
  const save = async () => {
    onClose();
    const { lastInsertRowId } = await addBlock(db, dayId, exercise, phase);
    await updateBlock(db, lastInsertRowId, { phase, sets: 1, rep_min: null, rep_max: null, target_rir: null, target_weight: null, rest_seconds: 0, duration_min: parseNum(minutes), pace: pace.trim() || null, notes: null });
  };
  return (
    <Sheet title={t('Kardiyo / ısınma')} onClose={onClose} footer={<Btn kind="primary" label={t('Ekle')} disabled={!parseNum(minutes)} onPress={save} />}>
      <Wrap>{QUICK_CARDIO.map((c) => <Chip key={c.id} icon={c.icon} label={c.label} on={exercise === c.id} onPress={() => setExercise(c.id)} />)}</Wrap>
      <Wrap>
        <Chip label={t('Başa (ısınma)')} on={phase === 'warmup'} onPress={() => setPhase('warmup')} />
        <Chip label={t('Sona (bitiş)')} on={phase === 'cooldown'} onPress={() => setPhase('cooldown')} />
      </Wrap>
      <Row>
        <NumField label={t('Süre (dk)')} value={minutes} onChangeText={setMinutes} />
        <Field label={t('Tempo')} value={pace} onChangeText={setPace} placeholder={t('Örn. 5,5 km/s, %3 eğim')} style={{ flex: 2 }} />
      </Row>
      <Btn icon="magnify" label={t('Diğer kardiyo hareketleri')} onPress={() => { onClose(); router.push(`/exercises?dayId=${dayId}&kind=cardio&phase=${phase}`); }} />
    </Sheet>
  );
}

function BlockSheet({ block: b, onClose }: { block: Block; onClose: () => void }) {
  const db = useDb();
  const [phase, setPhase] = useState<Phase>(b.phase);
  const [f, setF] = useState({
    sets: String(b.sets), repMin: editNum(b.rep_min), repMax: editNum(b.rep_max), rir: editNum(b.target_rir), weight: editNum(b.target_weight),
    rest: String(b.rest_seconds), minutes: editNum(b.duration_min), pace: b.pace ?? '', notes: b.notes ?? '',
  });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const save = () => {
    const [a, z] = [parseInteger(f.repMin), parseInteger(f.repMax)];
    onClose();
    void updateBlock(db, b.id, {
      phase, sets: Math.min(20, Math.max(1, parseInteger(f.sets) ?? b.sets)),
      rep_min: a != null && z != null ? Math.min(a, z) : a, rep_max: a != null && z != null ? Math.max(a, z) : z,
      target_rir: parseInteger(f.rir), target_weight: parseNum(f.weight), rest_seconds: parseInteger(f.rest) ?? 0,
      duration_min: parseNum(f.minutes), pace: f.pace.trim() || null, notes: f.notes.trim() || null,
    });
  };
  return (
    <Sheet title={b.title} onClose={onClose} footer={<Btn kind="primary" label={t('Kaydet')} onPress={save} />}>
      {b.kind === 'strength' ? (
        <>
          <Row><NumField label={t('Set')} value={f.sets} onChangeText={set('sets')} /><NumField label={t('En az tekrar')} value={f.repMin} onChangeText={set('repMin')} /><NumField label={t('En çok')} value={f.repMax} onChangeText={set('repMax')} /></Row>
          <Row><NumField label={t('Hedef kg')} value={f.weight} onChangeText={set('weight')} placeholder={t('Son')} /><NumField label={t('Hedef RIR')} value={f.rir} onChangeText={set('rir')} /><NumField label={t('Dinlenme (sn)')} value={f.rest} onChangeText={set('rest')} /></Row>
          <T v="small">{t('RIR: sette tükenişe kaç tekrar kala bıraktığın. Hedef kg boşsa son antrenmandaki ağırlık gelir.')}</T>
        </>
      ) : (
        <Row><NumField label={t('Süre (dk)')} value={f.minutes} onChangeText={set('minutes')} /><Field label={t('Tempo')} value={f.pace} onChangeText={set('pace')} style={{ flex: 2 }} /></Row>
      )}
      <Wrap>{PHASES.map((p) => <Chip key={p.value} label={p.label} on={phase === p.value} onPress={() => setPhase(p.value)} />)}</Wrap>
      <Field label={t('Not')} value={f.notes} onChangeText={set('notes')} multiline />
      <Row>
        <Btn icon="arrow-up" label={t('Yukarı')} style={{ flex: 1 }} onPress={() => moveBlock(db, b.id, -1)} />
        <Btn icon="arrow-down" label={t('Aşağı')} style={{ flex: 1 }} onPress={() => moveBlock(db, b.id, 1)} />
      </Row>
      <Btn icon="information-outline" label={t('Hareketin anlatımı')} onPress={() => { onClose(); router.push(`/exercise/${encodeURIComponent(b.exercise_id)}`); }} />
      <Btn kind="danger" icon="trash-can-outline" label={t('Programdan çıkar')} onPress={() => { onClose(); void deleteBlock(db, b.id); }} />
    </Sheet>
  );
}
