import { t } from '@/i18n';
import { View } from 'react-native';
import { fmtClock } from '@/domain/dates';
import { adjustRest, stopRest, useRest } from '@/services/restTimer';
import { C } from './theme';
import { Bar, Btn, Row, T } from './ui';

/** Başparmak hizasında, sekmelerin hemen üstünde. */
export function RestBar() {
  const rest = useRest();
  if (!rest) return null;
  return (
    <View style={{ backgroundColor: C.surface, borderTopWidth: 1, borderColor: C.line, padding: 12, gap: 10 }}>
      <Bar ratio={rest.remaining / rest.total} />
      <Row>
        <View style={{ flex: 1 }} accessible accessibilityRole="timer" accessibilityLabel={t('Dinlenme, kalan {0} saniye', rest.remaining)}>
          <T v="small">{t('Dinlenme')}</T>
          <T v="hero" style={{ fontVariant: ['tabular-nums'] }}>{fmtClock(rest.remaining)}</T>
        </View>
        <Btn label="−15" onPress={() => adjustRest(-15)} />
        <Btn label="+15" onPress={() => adjustRest(15)} />
        <Btn label={t('Geç')} kind="primary" onPress={stopRest} />
      </Row>
    </View>
  );
}
