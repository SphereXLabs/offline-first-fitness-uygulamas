import { t } from '@/i18n';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { BodyMap } from '@/components/BodyMap';
import { ExerciseMedia, hasMedia } from '@/components/ExerciseMedia';
import { Sheet } from '@/components/Sheet';
import { C } from '@/components/theme';
import { Btn, Card, Chip, Field, IconBtn, Row, Screen, Section, T, Wrap } from '@/components/ui';
import { getExercise, setExternalUrl, setFavorite, setPlaces, type Exercise } from '@/db/repos/exercises';
import { previousSets } from '@/db/repos/workouts';
import { equipmentLabel } from '@/domain/labels';
import { fmtNum } from '@/domain/text';
import { useDb, useLive } from '@/hooks/db';
import { normalizeMuscleWikiUrl, openMuscleWiki } from '@/services/muscleWiki';

const level = (l: string) => ({ beginner: t('Başlangıç'), intermediate: t('Orta'), expert: t('İleri') })[l] ?? l;

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useDb();
  const [english, setEnglish] = useState(false);
  const [linking, setLinking] = useState(false);
  const e = useLive((d) => getExercise(d, id), [id]);
  const last = useLive((d) => previousSets(d, id), [id]);
  if (!e) return <Screen>{e === null && <T>{t('Hareket bulunamadı.')}</T>}</Screen>;
  return (
    <Screen>
      <Stack.Screen options={{ headerRight: () => <IconBtn icon={e.isFavorite ? 'star' : 'star-outline'} color={e.isFavorite ? C.accent : C.dim} label={e.isFavorite ? t('Favoriden çıkar') : t('Favoriye ekle')} onPress={() => setFavorite(db, id, !e.isFavorite)} /> }} />
      <T v="hero" accessibilityRole="header">{e.title}</T>
      <T v="small">{[e.nameTr && e.nameTr !== e.name && e.name, equipmentLabel(e.equipment), e.level && level(e.level)].filter(Boolean).join(' · ')}</T>
      <ExerciseMedia id={id} />
      {!hasMedia(id) && e.source === 'library' && <T v="small">{t('Bu hareketin açık lisanslı gösterimi yok; kas haritası ve anlatım aşağıda.')}</T>}
      {e.primaryMuscles.length > 0 && <Card><BodyMap primary={e.primaryMuscles} secondary={e.secondaryMuscles} /></Card>}

      <Btn kind="primary" icon="open-in-new" label={t('Detaylı Anlatım / MuscleWiki\'de Gör')} onPress={() => openMuscleWiki(e)} />
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="small" style={{ flex: 1 }}>{e.externalUrl ? t('Sabitlediğin sayfa tarayıcıda açılır.') : t('Tarayıcıda MuscleWiki araması açılır.')}</T>
        <Btn label={e.externalUrl ? t('Linki değiştir') : t('Link sabitle')} onPress={() => setLinking(true)} />
      </Row>

      <Section title={t('Nerede yapılır?')}>
        <Wrap>
          <Chip icon="home-outline" label={t('Ev')} on={e.atHome} onPress={() => setPlaces(db, id, !e.atHome, e.atGym)} />
          <Chip icon="weight-lifter" label={t('Salon')} on={e.atGym} onPress={() => setPlaces(db, id, e.atHome, !e.atGym)} />
        </Wrap>
      </Section>
      {!!last?.length && (
        <Section title={t('Son antrenman')}>
          <Card>
            <T>{last.map((x) => (x.duration_min != null ? t('{0} dk', fmtNum(x.duration_min)) : `${x.weight != null ? `${fmtNum(x.weight)} kg × ` : ''}${x.reps ?? '–'}${x.rir != null ? ` (RIR ${x.rir})` : ''}`)).join('\n')}</T>
          </Card>
        </Section>
      )}
      {e.instructions.length > 0 && (
        <Section title={t('Yapılışı')}>
          {(english ? e.instructionsEn : e.instructions).map((line, i) => (
            <Row key={i} style={{ alignItems: 'flex-start', gap: 12 }}>
              <T v="number" color={C.dim} style={{ width: 24 }}>{i + 1}</T>
              <T style={{ flex: 1 }}>{line}</T>
            </Row>
          ))}
          {e.autoTranslated && (
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="small" style={{ flex: 1 }}>{english ? t('Özgün İngilizce metin') : t('Otomatik çeviri; hata olabilir.')}</T>
              <Btn label={english ? t('Türkçesini göster') : t('İngilizcesini göster')} onPress={() => setEnglish(!english)} />
            </Row>
          )}
        </Section>
      )}
      {linking && <LinkSheet e={e} onClose={() => setLinking(false)} />}
    </Screen>
  );
}

function LinkSheet({ e, onClose }: { e: Exercise; onClose: () => void }) {
  const db = useDb();
  const [url, setUrl] = useState(e.externalUrl ?? '');
  const valid = normalizeMuscleWikiUrl(url);
  const save = (value: string | null) => { onClose(); void setExternalUrl(db, e.id, value); };
  return (
    <Sheet title={t('MuscleWiki linki')} onClose={onClose} footer={
      <>
        <Btn kind="primary" label={t('Kaydet')} disabled={!valid} onPress={() => save(valid)} />
        {e.externalUrl && <Btn kind="danger" label={t('Linki kaldır')} onPress={() => save(null)} />}
      </>
    }>
      <T color={C.dim}>{t('Hareketin sayfasını tarayıcıda bulduysan adresini buraya yapıştır; düğme bundan sonra doğrudan o sayfayı açar.')}</T>
      <Field label={t('Sayfa adresi')} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://musclewiki.com/…" error={url.trim() && !valid ? t('musclewiki.com adresi olmalı') : null} />
    </Sheet>
  );
}
