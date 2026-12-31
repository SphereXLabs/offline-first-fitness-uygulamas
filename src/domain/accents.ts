import { t } from '@/i18n';

/** Vurgu renkleri. Sarı herkese açık; ötekiler, isteyenin izlediği ödüllü reklamla bir süreliğine açılır. */
export const ACCENTS = { yellow: '#F5C33B', copper: '#F2995C', turquoise: '#4FC9CF', violet: '#B79CF5', pink: '#F48FB8' } as const;
export type Accent = keyof typeof ACCENTS;
export const accentName = (a: Accent) => ({ yellow: t('Sarı'), copper: t('Bakır'), turquoise: t('Turkuaz'), violet: t('Mor'), pink: t('Pembe') })[a];

const DAY = 86_400_000;
/** Bir reklamın açtığı süre ve art arda izlenirse birikebilecek en uzun süre */
export const REWARD_DAYS = 7;
export const MAX_DAYS = 30;

export const isOpen = (until: number, now: number) => until > now;
/** Süre üst üste eklenir. Telefon saati geri alınmışsa ileri tarihli eski süre MAX_DAYS ile sınırlanır. */
export const extend = (until: number, now: number) => Math.min(Math.max(until, now) + REWARD_DAYS * DAY, now + MAX_DAYS * DAY);
export const daysLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / DAY));
/** Süre bitince seçim silinmez, yalnızca sarıya dönülür; yeniden açılınca seçilen renk geri gelir. */
export const activeAccent = (chosen: string, until: number, now: number): Accent => (isOpen(until, now) && Object.hasOwn(ACCENTS, chosen) ? (chosen as Accent) : 'yellow');
