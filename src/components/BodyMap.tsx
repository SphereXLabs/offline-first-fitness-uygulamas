import { t } from '@/i18n';
import Body, { type ExtendedBodyPart } from 'react-native-body-highlighter';
import { View } from 'react-native';
import { MUSCLES, muscleLabel } from '@/domain/labels';
import { C } from './theme';
import { Row, T } from './ui';

/** Çalışan kasları önden ve arkadan gösterir. Tamamen vektörel ve uygulama içinde; internet gerekmez. */
export function BodyMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const main = new Set(primary.flatMap((m) => MUSCLES[m]?.slugs ?? []));
  const support = new Set(secondary.flatMap((m) => MUSCLES[m]?.slugs ?? []).filter((x) => !main.has(x)));
  const data: ExtendedBodyPart[] = [
    ...[...main].map((slug) => ({ slug, color: C.accent })),
    ...[...support].map((slug) => ({ slug, color: '#8A7436' })),
  ];
  const label = t('Ana: {0}{1}', primary.map(muscleLabel).join(', ') || 'genel', secondary.length ? t(' · Yardımcı: {0}', secondary.map(muscleLabel).join(', ')) : '');
  return (
    <View style={{ gap: 10 }} accessible accessibilityLabel={label}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
        {(['front', 'back'] as const).map((side) => (
          <Body key={side} data={data} side={side} gender="male" scale={0.72} border="none" defaultFill={C.line} />
        ))}
      </View>
      <Row style={{ flexWrap: 'wrap' }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} />
        <T v="small" color={C.text}>{primary.map(muscleLabel).join(', ') || 'Genel'}</T>
        {secondary.length > 0 && (
          <>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#8A7436' }} />
            <T v="small">{secondary.map(muscleLabel).join(', ')}</T>
          </>
        )}
      </Row>
    </View>
  );
}
