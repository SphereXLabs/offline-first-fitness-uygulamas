import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, Linking, Pressable, View } from 'react-native';
import { DRAWINGS, VIDEOS } from '@/domain/media.generated';
import { t } from '@/i18n';
import { C, R } from './theme';
import { Icon, T } from './ui';

export const hasMedia = (id: string) => id in VIDEOS || id in DRAWINGS;

/** Hareketin döngülü gösterimi: varsa kısa video, yoksa iki duruşlu çizim. İkisi de uygulamanın içindedir. */
export function ExerciseMedia({ id }: { id: string }) {
  if (id in VIDEOS) return <Clip key={id} id={id} />;
  if (id in DRAWINGS) return <Drawing key={id} id={id} />;
  return null;
}

const frame = { width: '100%', aspectRatio: 16 / 9, borderRadius: R.card, overflow: 'hidden', backgroundColor: C.surface } as const;

function Credit({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" hitSlop={8}>
      <T v="small" color={C.faint}>{label} · CC BY-SA 4.0</T>
    </Pressable>
  );
}

function Clip({ id }: { id: string }) {
  const [source, , wger] = VIDEOS[id];
  const [paused, setPaused] = useState(false);
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers'; // müzik çalıyorsa kesme
    p.play();
  });
  const toggle = () => {
    if (paused) player.play();
    else player.pause();
    setPaused(!paused);
  };
  return (
    <View style={{ gap: 6 }}>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={paused ? t('Videoyu oynat') : t('Videoyu durdur')} style={frame}>
        <VideoView player={player} nativeControls={false} contentFit="cover" style={{ width: '100%', height: '100%' }} />
        {paused && <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><Icon name="play-circle" size={56} /></View>}
      </Pressable>
      <Credit label="wger.de · Goulart" url={`https://wger.de/en/exercise/${wger}/view/`} />
    </View>
  );
}

function Drawing({ id }: { id: string }) {
  const [step, setStep] = useState(0);
  const [moving, setMoving] = useState(true);
  useEffect(() => {
    // Telefonda "hareketi azalt" açıksa iki duruş dokunarak değişir
    AccessibilityInfo.isReduceMotionEnabled().then((on) => on && setMoving(false)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setStep((s) => 1 - s), 1100);
    return () => clearInterval(timer);
  }, [moving]);
  return (
    <View style={{ gap: 6 }}>
      <Pressable onPress={() => { setMoving(false); setStep(1 - step); }} accessibilityRole="button" accessibilityLabel={t('Hareketin {0} duruşu', step ? t('bitiş') : t('başlangıç'))} style={[frame, { alignItems: 'center', justifyContent: 'center' }]}>
        {DRAWINGS[id].map((src, i) => (
          <Image key={i} source={src} tintColor={C.text} resizeMode="contain" style={{ position: 'absolute', width: '100%', height: '94%', opacity: i === step ? 1 : 0 }} />
        ))}
        <View style={{ position: 'absolute', bottom: 10, flexDirection: 'row', gap: 6 }}>
          {[0, 1].map((i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i === step ? C.accent : C.line }} />)}
        </View>
      </Pressable>
      <Credit label="Everkinetic" url="https://github.com/everkinetic/data" />
    </View>
  );
}

/** Listelerdeki küçük görsel. Görseli olmayan harekette dambıl simgesi. */
export function ExerciseThumb({ id, onPress, title }: { id: string; onPress?: () => void; title: string }) {
  const video = VIDEOS[id];
  const drawing = DRAWINGS[id];
  const box = { width: 56, height: 56, borderRadius: R.control, overflow: 'hidden', backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' } as const;
  const content = video ? <Image source={video[1]} style={{ width: 56, height: 56 }} /> : drawing ? <Image source={drawing[1]} tintColor={C.text} resizeMode="contain" style={{ width: 52, height: 52 }} /> : <Icon name="dumbbell" color={C.faint} />;
  if (!onPress) return <View style={box}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('{0} gösterimi', title)} style={({ pressed }) => [box, pressed && { opacity: 0.6 }]}>
      {content}
      {(video || drawing) && <View style={{ position: 'absolute', right: 2, bottom: 2, backgroundColor: '#000A', borderRadius: 8 }}><Icon name="play" size={14} /></View>}
    </Pressable>
  );
}
