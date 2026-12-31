import { t } from '@/i18n';
import * as Notifications from 'expo-notifications';
import type { Database } from '@/db/database';
import { getSetting } from '@/db/repos/settings';
import { listSupplements } from '@/db/repos/supplements';
import { TIMINGS } from '@/domain/labels';

/** Yalnızca cihazda planlanan yerel bildirimler; push/sunucu yok. */
const REST_ID = 'rest-timer';
const slotId = (timing: string) => `supplement-${timing}`;

Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    // Uygulama açıkken dinlenme sayacı zaten ekranda; yalnızca ses çalsın.
    const visible = n.request.identifier !== REST_ID;
    return { shouldShowBanner: visible, shouldShowList: visible, shouldPlaySound: true, shouldSetBadge: false };
  },
});

export async function setupChannels() {
  await Notifications.setNotificationChannelAsync('rest', { name: t('Dinlenme sayacı'), importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] });
  await Notifications.setNotificationChannelAsync('supplement', { name: t('Supplement hatırlatıcıları'), importance: Notifications.AndroidImportance.DEFAULT });
}

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return current.canAskAgain ? (await Notifications.requestPermissionsAsync()).granted : false;
}

export async function scheduleRest(endAt: number) {
  if (!(await ensurePermission())) return;
  await Notifications.scheduleNotificationAsync({
    identifier: REST_ID,
    content: { title: t('Dinlenme bitti'), body: t('Sıradaki set seni bekliyor.'), sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: endAt, channelId: 'rest' },
  });
}
export const cancelRest = () => Notifications.cancelScheduledNotificationAsync(REST_ID);

/** Zaman dilimi başına günde tek bildirim. Supplement, saat veya yedek değiştikçe baştan kurulur. */
let muted = false;
/** Örnek kipte gerçek hatırlatıcılara dokunulmaz. */
export const muteReminders = (on: boolean) => {
  muted = on;
};
export async function rescheduleSupplements(db: Database) {
  if (muted) return;
  const [slots, supplements] = [await getSetting(db, 'reminders'), await listSupplements(db)];
  for (const { value, short } of TIMINGS) {
    await Notifications.cancelScheduledNotificationAsync(slotId(value));
    const names = supplements.filter((s) => s.is_active && s.timings.includes(value)).map((s) => s.name);
    if (!slots[value]?.enabled || !names.length) continue;
    const [hour, minute] = slots[value].time.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      identifier: slotId(value),
      content: { title: short, body: names.join(', ') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'supplement' },
    });
  }
}
