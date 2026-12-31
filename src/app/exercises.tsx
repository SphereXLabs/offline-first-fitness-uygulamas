import { t } from '@/i18n';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseThumb } from '@/components/ExerciseMedia';
import { ExercisePreview } from '@/components/ExercisePreview';
import { HelpBtn } from '@/components/Help';
import { PlaceTags } from '@/components/PlaceTags';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Btn, Chip, Divider, Field, HScroll, Icon, IconBtn, ListRow, Row, T, Wrap } from '@/components/ui';
import { createCustomExercise, searchExercises, type Exercise, type Place } from '@/db/repos/exercises';
import { addBlock } from '@/db/repos/programs';
import { addWorkoutItem } from '@/db/repos/workouts';
import { EQUIPMENT, equipmentLabel, MUSCLES, muscleLabel, type Phase } from '@/domain/labels';
import { useDb, useLive } from '@/hooks/db';

/** Kütüphane. dayId veya workoutId verilirse seçici olarak çalışır: + dokunuşu hemen ekler, ekran açık kalır. */
export default function Exercises() {
  const params = useLocalSearchParams<{ dayId?: string; workoutId?: string; kind?: 'cardio'; phase?: Phase }>();
  const db = useDb();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [kind, setKind] = useState<'strength' | 'cardio' | null>(params.kind ?? null);
  const [muscle, setMuscle] = useState<string | null>(null);
  const [favorites, setFavorites] = useState(false);
  const [added, setAdded] = useState<string[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  // Derin linkten gelebilir: sayı olmayan kimlik yok sayılır
  const [dayId, workoutId] = [Number(params.dayId) || 0, Number(params.workoutId) || 0];
  const picking = !!(dayId || workoutId);
  const list = useLive((d) => searchExercises(d, { query, place, muscle, kind, favorites }), [query, place, muscle, kind, favorites]);

  const add = async (id: string) => {
    setAdded((a) => [...a, id]);
    if (dayId) await addBlock(db, dayId, id, params.phase === 'warmup' || params.phase === 'cooldown' ? params.phase : 'main');
    else if (workoutId) await addWorkoutItem(db, workoutId, id);
  };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: picking ? t('Hareket ekle') : t('Hareketler'), headerRight: () => <Row style={{ gap: 0 }}><HelpBtn topic="exercises" /><IconBtn icon="plus" label={t('Kendi hareketini oluştur')} onPress={() => setCreating(true)} /></Row> }} />
      <View style={{ paddingHorizontal: 16, gap: 10, paddingBottom: 10 }}>
        <Field label={t('Ara')} value={query} onChangeText={setQuery} placeholder={t('Hareket, kas veya ekipman')} autoCorrect={false} />
        <HScroll>
          <Chip icon="home-outline" label={t('Ev')} on={place === 'home'} onPress={() => setPlace(place === 'home' ? null : 'home')} />
          <Chip icon="weight-lifter" label={t('Salon')} on={place === 'gym'} onPress={() => setPlace(place === 'gym' ? null : 'gym')} />
          <Chip icon="star-outline" label={t('Favori')} on={favorites} onPress={() => setFavorites(!favorites)} />
          <Chip icon="run-fast" label={t('Kardiyo')} on={kind === 'cardio'} onPress={() => { setKind(kind === 'cardio' ? null : 'cardio'); setMuscle(null); }} />
          {kind !== 'cardio' && Object.entries(MUSCLES).map(([key, m]) => <Chip key={key} label={m.label} on={muscle === key} onPress={() => setMuscle(muscle === key ? null : key)} />)}
        </HScroll>
      </View>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ItemSeparatorComponent={Divider}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 24 }}
        renderItem={({ item }) => <ExerciseRow e={item} added={added.includes(item.id)} onAdd={picking ? () => add(item.id) : undefined} onPreview={() => setPreview(item.id)} />}
        ListEmptyComponent={list ? (
          <View style={{ gap: 12, paddingTop: 24 }}>
            <T color={C.dim}>{t('Bu aramaya uyan hareket yok. Filtreleri azaltabilir veya kendi hareketini oluşturabilirsin.')}</T>
            <Btn icon="plus" label={t('Kendi hareketini oluştur')} onPress={() => setCreating(true)} />
          </View>
        ) : undefined}
      />
      {picking && added.length > 0 && (
        <View style={{ padding: 12, paddingBottom: insets.bottom + 12, backgroundColor: C.surface }}>
          <Btn kind="primary" icon="check" label={t('Bitti · {0} hareket eklendi', added.length)} onPress={() => router.back()} />
        </View>
      )}
      {preview && <ExercisePreview id={preview} onClose={() => setPreview(null)} action={picking ? { label: t('Ekle'), onPress: () => void add(preview) } : undefined} />}
      {creating && <CreateSheet name={query} onClose={() => setCreating(false)} onCreated={(id) => (picking ? add(id) : router.push(`/exercise/${encodeURIComponent(id)}`))} />}
    </View>
  );
}

function ExerciseRow({ e, added, onAdd, onPreview }: { e: Exercise; added: boolean; onAdd?: () => void; onPreview: () => void }) {
  const sub = [e.nameTr && e.nameTr !== e.name && e.name, e.primaryMuscles.map(muscleLabel).join(', '), equipmentLabel(e.equipment)].filter(Boolean).join(' · ');
  return (
    <Row style={{ gap: 10 }}>
      <ExerciseThumb id={e.id} title={e.title} onPress={onPreview} />
      <View style={{ flex: 1, paddingVertical: 4 }}>
        <ListRow title={e.title} sub={sub} onPress={() => router.push(`/exercise/${encodeURIComponent(e.id)}`)} right={<Row style={{ gap: 6 }}>{e.isFavorite && <Icon name="star" size={16} color={C.accent} />}<PlaceTags home={e.atHome} gym={e.atGym} /></Row>} />
      </View>
      {onAdd && <IconBtn icon={added ? 'check-circle' : 'plus-circle-outline'} color={added ? C.green : C.accent} label={added ? t('{0} eklendi, bir daha ekle', e.title) : t('{0} ekle', e.title)} onPress={onAdd} />}
    </Row>
  );
}

function CreateSheet({ name: initial, onClose, onCreated }: { name: string; onClose: () => void; onCreated: (id: string) => void }) {
  const db = useDb();
  const [name, setName] = useState(initial);
  const [kind, setKind] = useState<'strength' | 'cardio'>('strength');
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [home, setHome] = useState(true);
  const [gym, setGym] = useState(true);
  const save = async () => {
    const id = await createCustomExercise(db, { name: name.trim(), kind, muscle, equipment, atHome: home, atGym: gym });
    onClose();
    onCreated(id);
  };
  return (
    <Sheet title={t('Kendi hareketin')} onClose={onClose} footer={<Btn kind="primary" label={t('Oluştur')} disabled={!name.trim() || (!home && !gym)} onPress={save} />}>
      <Field label={t('Ad')} value={name} onChangeText={setName} />
      <Wrap>
        <Chip label={t('Ağırlık / direnç')} on={kind === 'strength'} onPress={() => setKind('strength')} />
        <Chip label={t('Kardiyo')} on={kind === 'cardio'} onPress={() => setKind('cardio')} />
      </Wrap>
      <T v="small">{t('Nerede yapılır?')}</T>
      <Wrap><Chip label={t('Ev')} on={home} onPress={() => setHome(!home)} /><Chip label={t('Salon')} on={gym} onPress={() => setGym(!gym)} /></Wrap>
      {kind === 'strength' && (
        <>
          <T v="small">{t('Ana kas')}</T>
          <Wrap>{Object.entries(MUSCLES).map(([k, m]) => <Chip key={k} label={m.label} on={muscle === k} onPress={() => setMuscle(muscle === k ? null : k)} />)}</Wrap>
        </>
      )}
      <T v="small">{t('Ekipman')}</T>
      <Wrap>{Object.entries(EQUIPMENT).map(([k, l]) => <Chip key={k} label={l} on={equipment === k} onPress={() => setEquipment(equipment === k ? null : k)} />)}</Wrap>
    </Sheet>
  );
}
