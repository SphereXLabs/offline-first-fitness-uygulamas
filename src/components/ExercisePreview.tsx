import { router } from 'expo-router';
import { getExercise } from '@/db/repos/exercises';
import { equipmentLabel, muscleLabel } from '@/domain/labels';
import { useLive } from '@/hooks/db';
import { t } from '@/i18n';
import { BodyMap } from './BodyMap';
import { ExerciseMedia, hasMedia } from './ExerciseMedia';
import { Sheet } from './Sheet';
import { C } from './theme';
import { Btn, Row, T } from './ui';

/** Hareketi, bulunduğun ekrandan çıkmadan gösterir. */
export function ExercisePreview({ id, onClose, action }: { id: string; onClose: () => void; action?: { label: string; onPress: () => void } }) {
  const e = useLive((d) => getExercise(d, id), [id]);
  if (!e) return null;
  return (
    <Sheet title={e.title} onClose={onClose} footer={
      <>
        {action && <Btn kind="primary" icon="plus" label={action.label} onPress={() => { onClose(); action.onPress(); }} />}
        <Btn icon="book-open-variant" label={t('Tüm anlatımı aç')} onPress={() => { onClose(); router.push(`/exercise/${encodeURIComponent(id)}`); }} />
      </>
    }>
      {hasMedia(id) ? <ExerciseMedia id={id} /> : e.primaryMuscles.length > 0 && <BodyMap primary={e.primaryMuscles} secondary={e.secondaryMuscles} />}
      <T v="small">{[e.primaryMuscles.map(muscleLabel).join(', '), equipmentLabel(e.equipment)].filter(Boolean).join(' · ')}</T>
      {e.instructions.map((line, i) => (
        <Row key={i} style={{ alignItems: 'flex-start' }}>
          <T v="strong" color={C.dim} style={{ width: 20 }}>{i + 1}</T>
          <T style={{ flex: 1 }}>{line}</T>
        </Row>
      ))}
      {e.autoTranslated && <T v="small">{t('Otomatik çeviri; özgün İngilizce metin hareket sayfasında.')}</T>}
    </Sheet>
  );
}
