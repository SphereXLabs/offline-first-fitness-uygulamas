import type { Slug } from 'react-native-body-highlighter';
import { t } from '@/i18n';

/** label/short her okunuşta seçili dilde döner. */

export const MUSCLES: Record<string, { label: string; slugs: Slug[] }> = {
  chest: { get label() { return t('Göğüs'); }, slugs: ['chest'] },
  lats: { get label() { return t('Kanat'); }, slugs: ['upper-back'] },
  'middle back': { get label() { return t('Orta sırt'); }, slugs: ['upper-back'] },
  'lower back': { get label() { return t('Bel'); }, slugs: ['lower-back'] },
  traps: { get label() { return t('Trapez'); }, slugs: ['trapezius'] },
  shoulders: { get label() { return t('Omuz'); }, slugs: ['deltoids'] },
  biceps: { get label() { return t('Ön kol (biceps)'); }, slugs: ['biceps'] },
  triceps: { get label() { return t('Arka kol (triceps)'); }, slugs: ['triceps'] },
  forearms: { get label() { return t('Bilek / ön kol'); }, slugs: ['forearm'] },
  abdominals: { get label() { return t('Karın'); }, slugs: ['abs', 'obliques'] },
  quadriceps: { get label() { return t('Ön bacak'); }, slugs: ['quadriceps'] },
  hamstrings: { get label() { return t('Arka bacak'); }, slugs: ['hamstring'] },
  glutes: { get label() { return t('Kalça'); }, slugs: ['gluteal'] },
  calves: { get label() { return t('Baldır'); }, slugs: ['calves'] },
  adductors: { get label() { return t('İç bacak'); }, slugs: ['adductors'] },
  abductors: { get label() { return t('Dış kalça'); }, slugs: ['gluteal'] },
  neck: { get label() { return t('Boyun'); }, slugs: ['neck'] },
};
export const muscleLabel = (m: string) => MUSCLES[m]?.label ?? m;

export const EQUIPMENT: Record<string, string> = {
  get 'body only'() { return t('Vücut ağırlığı'); },
  get dumbbell() { return t('Dambıl'); },
  get barbell() { return t('Barbell'); },
  get machine() { return t('Makine'); },
  get cable() { return t('Kablo'); },
  get kettlebells() { return t('Kettlebell'); },
  get bands() { return t('Direnç bandı'); },
  get 'e-z curl bar'() { return t('EZ bar'); },
  get 'medicine ball'() { return t('Sağlık topu'); },
  get 'exercise ball'() { return t('Pilates topu'); },
  get 'foam roll'() { return t('Foam roller'); },
  get other() { return t('Diğer'); },
};
export const equipmentLabel = (e: string | null) => (e ? (EQUIPMENT[e] ?? e) : t('Ekipmansız'));

export const PROGRAM_TYPES = [
  { value: 'full_body', get label() { return t('Full Body'); } },
  { value: 'split', get label() { return t('Split'); } },
  { value: 'custom', get label() { return t('Özel'); } },
] as const;
export type ProgramType = (typeof PROGRAM_TYPES)[number]['value'];

export const PHASES = [
  { value: 'warmup', get label() { return t('Isınma'); } },
  { value: 'main', get label() { return t('Ana bölüm'); } },
  { value: 'cooldown', get label() { return t('Bitiş'); } },
] as const;
export type Phase = (typeof PHASES)[number]['value'];

export const PATTERNS = [
  { value: 'regular', get label() { return t('Normal'); } },
  { value: 'if', get label() { return t('IF'); } },
  { value: 'omad', get label() { return t('OMAD'); } },
  { value: 'custom', get label() { return t('Özel'); } },
] as const;
export type Pattern = (typeof PATTERNS)[number]['value'];

export const TIMINGS = [
  { value: 'main_meal', get label() { return t('Günün İlk / Ana Öğünü (Yemekle)'); }, get short() { return t('Ana öğünle'); }, icon: 'silverware-fork-knife', time: '13:00' },
  { value: 'pre_workout', get label() { return t('Antrenman Öncesi'); }, get short() { return t('Antrenman öncesi'); }, icon: 'lightning-bolt-outline', time: '17:30' },
  { value: 'post_workout', get label() { return t('Antrenman Sonrası'); }, get short() { return t('Antrenman sonrası'); }, icon: 'dumbbell', time: '19:30' },
  { value: 'bedtime', get label() { return t('Gece Yatmadan Önce'); }, get short() { return t('Yatmadan önce'); }, icon: 'weather-night', time: '23:00' },
] as const;
export type Timing = (typeof TIMINGS)[number]['value'];

export const INTAKES = [
  { value: 'any', get label() { return t('Fark etmez'); } },
  { value: 'with_food', get label() { return t('Yemekle'); } },
  { value: 'empty_stomach', get label() { return t('Aç karna'); } },
] as const;
export type Intake = (typeof INTAKES)[number]['value'];

export const BODY_METRICS = [
  { key: 'weight', get label() { return t('Kilo'); }, unit: 'kg' },
  { key: 'body_fat', get label() { return t('Yağ oranı'); }, unit: '%' },
  { key: 'waist', get label() { return t('Bel çevresi'); }, unit: 'cm' },
  { key: 'chest', get label() { return t('Göğüs'); }, unit: 'cm' },
  { key: 'arm', get label() { return t('Kol'); }, unit: 'cm' },
  { key: 'thigh', get label() { return t('Bacak'); }, unit: 'cm' },
  { key: 'hip', get label() { return t('Kalça çevresi'); }, unit: 'cm' },
  { key: 'neck', get label() { return t('Boyun'); }, unit: 'cm' },
] as const;
export type BodyMetric = (typeof BODY_METRICS)[number]['key'];

/** Programa hızlı eklenen kardiyo blokları → kütüphane id'leri */
export const QUICK_CARDIO = [
  { id: 'Walking_Treadmill', get label() { return t('Koşu bandı'); }, icon: 'walk' },
  { id: 'Elliptical_Trainer', get label() { return t('Eliptik'); }, icon: 'ski-cross-country' },
  { id: 'Bicycling_Stationary', get label() { return t('Bisiklet'); }, icon: 'bike' },
  { id: 'Rowing_Stationary', get label() { return t('Kürek'); }, icon: 'rowing' },
] as const;
