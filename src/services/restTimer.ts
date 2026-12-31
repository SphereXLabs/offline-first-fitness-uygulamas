import * as Haptics from 'expo-haptics';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { cancelRest, scheduleRest } from './notifications';

/**
 * Dinlenme sayacı bitiş ANINI tutar, saniye saymaz: ekran kapansa da doğru kalır.
 * Uygulama arka plandaysa bitişi planlanmış yerel bildirim haber verir.
 */
interface Rest { endAt: number; total: number }
let rest: Rest | null = null;
let timeout: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
// Planla/iptal çağrıları sırayla yürür; hızlı "Geç" dokunuşu ardında bildirim bırakmaz.
let pending: Promise<unknown> = Promise.resolve();
const queue = (job: () => Promise<unknown>) => (pending = pending.then(job).catch(() => {}));

function set(next: Rest | null) {
  rest = next;
  clearTimeout(timeout);
  listeners.forEach((l) => l());
  if (!next) {
    queue(cancelRest);
    return;
  }
  queue(() => scheduleRest(next.endAt));
  timeout = setTimeout(() => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    rest = null;
    listeners.forEach((l) => l());
  }, Math.max(0, next.endAt - Date.now()));
}

export const startRest = (seconds: number) => set(seconds > 0 ? { endAt: Date.now() + seconds * 1000, total: seconds } : null);
export function stopRest() {
  if (rest) set(null);
}
export function adjustRest(delta: number) {
  if (!rest) return;
  const endAt = rest.endAt + delta * 1000;
  set(endAt <= Date.now() ? null : { endAt, total: Math.max(rest.total + delta, 1) });
}

export function useRest() {
  const current = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => rest,
    () => null,
  );
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!current) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [current]);
  return current && { total: current.total, remaining: Math.min(current.total, Math.max(0, Math.ceil((current.endAt - now) / 1000))) };
}
