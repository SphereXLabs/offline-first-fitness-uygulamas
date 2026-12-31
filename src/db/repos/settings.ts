import { TIMINGS, type Timing } from '@/domain/labels';
import type { Lang } from '@/i18n';
import type { Queryable } from '../database';

export type ReminderSlots = Record<Timing, { enabled: boolean; time: string }>;

/** Yedekten gelen ayar için biçim denetimi */
export const isReminders = (v: unknown): v is ReminderSlots =>
  !!v && typeof v === 'object' && TIMINGS.every((t) => {
    const s = (v as Partial<ReminderSlots>)[t.value];
    return !!s && typeof s.enabled === 'boolean' && typeof s.time === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(s.time);
  });

export interface Settings {
  reminders: ReminderSlots;
  /** Uygulamaya gömülü kütüphanenin yüklü sürümü */
  library_bundle: number;
  /** GitHub'dan son başarılı eşitleme (epoch ms) */
  library_synced_at: number;
  /** null: telefon dili */
  language: Lang | null;
  /** Tanıtım turu görüldü */
  welcomed: boolean;
  /** Ana ekrandaki ilk adımlar kartı kapatıldı */
  steps_hidden: boolean;
  /** Seçilen vurgu rengi ve renklerin açık kalacağı an (epoch ms) */
  accent: string;
  colors_until: number;
}

/** Cihaza özgü anahtarlar; yedeğe girmez ve geri yüklemede korunur. */
export const DEVICE_KEYS: (keyof Settings)[] = ['library_bundle', 'library_synced_at', 'language', 'welcomed', 'accent', 'colors_until'];

const DEFAULTS: Settings = {
  reminders: Object.fromEntries(TIMINGS.map((t) => [t.value, { enabled: false, time: t.time }])) as ReminderSlots,
  library_bundle: 0,
  library_synced_at: 0,
  language: null,
  welcomed: false,
  steps_hidden: false,
  accent: 'yellow',
  colors_until: 0,
};

export async function getSetting<K extends keyof Settings>(db: Queryable, key: K): Promise<Settings[K]> {
  const row = await db.get<{ value: string }>('SELECT value FROM setting WHERE key = ?', [key]);
  return row ? (JSON.parse(row.value) as Settings[K]) : DEFAULTS[key];
}

export const setSetting = <K extends keyof Settings>(db: Queryable, key: K, value: Settings[K]) =>
  db.run('INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
    key,
    JSON.stringify(value),
  ]);
