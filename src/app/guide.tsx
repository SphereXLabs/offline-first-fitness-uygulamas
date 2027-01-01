import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { Steps } from '@/components/Help';
import { C } from '@/components/theme';
import { Btn, Card, Icon, Row, Screen, T, type IconName } from '@/components/ui';
import { guide, type TopicId } from '@/domain/guide';
import { useApp } from '@/hooks/app';
import { t } from '@/i18n';
import { adsAvailable } from '@/services/ads';

export default function Guide() {
  const { topic } = useLocalSearchParams<{ topic?: TopicId }>();
  const [open, setOpen] = useState<TopicId | null>(topic ?? null);
  const app = useApp();
  return (
    <Screen>
      <Stack.Screen options={{ title: t('Kullanım kılavuzu') }} />
      <T color={C.dim}>{t('Merak ettiğin bölüme dokun. Her ekranın üstündeki soru işareti de aynı anlatımı açar.')}</T>
      {guide().filter((g) => adsAvailable || g.id !== 'colors').map((g) => {
        const on = open === g.id;
        return (
          <Card key={g.id} style={{ gap: 14 }}>
            <Pressable onPress={() => setOpen(on ? null : g.id)} accessibilityRole="button" accessibilityState={{ expanded: on }}>
              <Row>
                <Icon name={g.icon as IconName} color={C.accent} size={26} />
                <T v="title" style={{ flex: 1 }}>{g.title}</T>
                <Icon name={on ? 'chevron-up' : 'chevron-down'} color={C.dim} />
              </Row>
              <T color={C.dim}>{g.intro}</T>
            </Pressable>
            {on && <Steps steps={g.steps} />}
            {on && g.go && <Btn icon="arrow-right" label={g.go.label} onPress={() => router.navigate(g.go!.href as Href)} />}
          </Card>
        );
      })}
      <Btn icon="play-circle-outline" label={t('Tanıtımı yeniden izle')} onPress={() => router.push('/welcome')} />
      {!app.demo && <Btn icon="flask-outline" label={t('Örnek verilerle gez')} onPress={() => app.startDemo()} />}
    </Screen>
  );
}
