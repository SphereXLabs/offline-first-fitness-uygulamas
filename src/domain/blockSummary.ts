import type { Block } from '@/db/repos/programs';
import { t } from '@/i18n';
import { fmtNum } from './text';

type Part = Pick<Block, 'kind' | 'duration_min' | 'pace' | 'sets' | 'rep_min' | 'rep_max' | 'target_weight' | 'target_rir' | 'rest_seconds'>;
/** "4 × 8–10 · 80 kg · RIR 2 · 90 sn dinlenme" */
export function blockSummary(b: Part, withRest = true) {
  if (b.kind === 'cardio') return [b.duration_min && t('{0} dk', fmtNum(b.duration_min)), b.pace].filter(Boolean).join(' · ') || t('Süre belirtilmedi');
  const reps = b.rep_min && b.rep_max && b.rep_min !== b.rep_max ? `${b.rep_min}–${b.rep_max}` : (b.rep_min ?? b.rep_max);
  return [
    reps ? `${b.sets} × ${reps}` : t('{0} set', b.sets),
    b.target_weight != null && `${fmtNum(b.target_weight)} kg`,
    b.target_rir != null && `RIR ${b.target_rir}`,
    withRest && t('{0} sn dinlenme', b.rest_seconds),
  ].filter(Boolean).join(' · ');
}
