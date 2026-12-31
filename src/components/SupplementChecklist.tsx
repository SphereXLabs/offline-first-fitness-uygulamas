import { Pressable, View } from 'react-native';
import { listSupplements, listTaken, setTaken } from '@/db/repos/supplements';
import { INTAKES, TIMINGS } from '@/domain/labels';
import { useDb, useLive } from '@/hooks/db';
import { C, TOUCH } from './theme';
import { Icon, T } from './ui';

/** Günün supplement listesi, zamanlamaya göre gruplu. */
export function SupplementChecklist({ day }: { day: string }) {
  const db = useDb();
  const supplements = useLive(listSupplements, []);
  const taken = useLive((d) => listTaken(d, day), [day]);
  if (!supplements || !taken) return null;
  return (
    <View style={{ gap: 14 }}>
      {TIMINGS.map((t) => {
        const list = supplements.filter((x) => x.is_active && x.timings.includes(t.value));
        if (!list.length) return null;
        return (
          <View key={t.value}>
            <T v="small">{t.label}</T>
            {list.map((x) => {
              const on = taken.has(`${x.id}:${t.value}`);
              const detail = [x.dose, x.intake !== 'any' && INTAKES.find((i) => i.value === x.intake)?.label, x.note].filter(Boolean).join(' · ');
              return (
                <Pressable
                  key={x.id}
                  onPress={() => setTaken(db, x.id, t.value, day, !on)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${x.name}, ${t.short}`}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH, opacity: pressed ? 0.6 : 1 })}
                >
                  <Icon name={on ? 'check-circle' : 'circle-outline'} size={26} color={on ? C.green : C.faint} />
                  <View style={{ flex: 1 }}>
                    <T v="strong" color={on ? C.dim : C.text}>{x.name}</T>
                    {!!detail && <T v="small">{detail}</T>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}
