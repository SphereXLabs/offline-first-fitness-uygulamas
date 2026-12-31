import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { guide, type TopicId } from '@/domain/guide';
import { t } from '@/i18n';
import { Sheet } from './Sheet';
import { C } from './theme';
import { Btn, IconBtn, Row, T } from './ui';

/** Sekme başlığı + o ekranı anlatan "?" düğmesi. */
export function Header({ title, topic, children }: { title: string; topic: TopicId; children?: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T v="hero" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      <HelpBtn topic={topic} />
      {children}
    </Row>
  );
}

export function HelpBtn({ topic }: { topic: TopicId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconBtn icon="help-circle-outline" label={t('Bu ekran nasıl kullanılır?')} onPress={() => setOpen(true)} />
      {open && <HelpSheet topic={topic} onClose={() => setOpen(false)} />}
    </>
  );
}

function HelpSheet({ topic, onClose }: { topic: TopicId; onClose: () => void }) {
  const g = guide().find((x) => x.id === topic)!;
  return (
    <Sheet title={g.title} onClose={onClose} footer={<Btn icon="book-open-variant" label={t('Tüm kılavuzu aç')} onPress={() => { onClose(); router.push(`/guide?topic=${topic}`); }} />}>
      <T color={C.dim}>{g.intro}</T>
      <Steps steps={g.steps} />
    </Sheet>
  );
}

export const Steps = ({ steps }: { steps: string[] }) => (
  <View style={{ gap: 12 }}>
    {steps.map((s, i) => (
      <Row key={i} style={{ alignItems: 'flex-start', gap: 12 }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' }}><T v="small" color={C.accent} style={{ fontWeight: '700' }}>{i + 1}</T></View>
        <T style={{ flex: 1 }}>{s}</T>
      </Row>
    ))}
  </View>
);
