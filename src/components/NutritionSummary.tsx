import { t } from '@/i18n';
import { View } from 'react-native';
import type { Macros, NutritionTarget } from '@/db/repos/nutrition';
import { PATTERNS } from '@/domain/labels';
import { fmtNum } from '@/domain/text';
import { C } from './theme';
import { Bar, Row, T } from './ui';

export function NutritionSummary({ total, target }: { total: Macros; target: NutritionTarget | null }) {
  const lines = [
    { label: t('Kalori'), unit: 'kcal', value: total.kcal, goal: target?.kcal },
    { label: t('Protein'), unit: 'g', value: total.protein, goal: target?.protein },
  ];
  const minor = [
    { label: t('Karbonhidrat'), value: total.carbs, goal: target?.carbs },
    { label: t('Yağ'), value: total.fat, goal: target?.fat },
  ].filter((m) => m.value || m.goal);
  return (
    <View style={{ gap: 12 }}>
      {target && (
        <T v="small">{t('{0} düzen{1}', PATTERNS.find((p) => p.value === target.pattern)?.label, target.window_start && target.window_end ? t(' · Yeme aralığı {0}–{1}', target.window_start, target.window_end) : '')}</T>
      )}
      {lines.map((l) => (
        <View key={l.label} style={{ gap: 6 }}>
          <Row style={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
            <T v="small">{l.label}</T>
            <T v="small"><T v="number">{fmtNum(l.value, 0)}</T>{l.goal ? ` / ${fmtNum(l.goal, 0)}` : ''} {l.unit}</T>
          </Row>
          {!!l.goal && <Bar ratio={l.value / l.goal} />}
        </View>
      ))}
      {minor.length > 0 && (
        <T v="small" color={C.dim}>{minor.map((m) => `${m.label} ${fmtNum(m.value, 0)}${m.goal ? ` / ${fmtNum(m.goal, 0)}` : ''} g`).join('  ·  ')}</T>
      )}
    </View>
  );
}
