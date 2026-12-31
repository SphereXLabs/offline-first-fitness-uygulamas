import { t } from '@/i18n';
import { addDays, relativeDay } from '@/domain/dates';
import { IconBtn, Row, T } from './ui';

export const DayPicker = ({ day, today, onChange }: { day: string; today: string; onChange: (d: string) => void }) => (
  <Row style={{ justifyContent: 'space-between', gap: 0 }}>
    <IconBtn icon="chevron-left" label={t('Önceki gün')} onPress={() => onChange(addDays(day, -1))} />
    <T v="title">{relativeDay(day, today)}</T>
    <IconBtn icon="chevron-right" label={t('Sonraki gün')} disabled={day >= today} onPress={() => onChange(addDays(day, 1))} />
  </Row>
);
