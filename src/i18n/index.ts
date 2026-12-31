import { DE } from './de';
import { EN } from './en';
import { ES } from './es';
import { FR } from './fr';
import { IT } from './it';
import { PT } from './pt';

/**
 * Yedi dilli metin. Anahtar Türkçe metnin kendisidir: `t('Kaydet')`, `t('{0} set', 4)`.
 * Karşılıklar <dil>.ts dosyalarında; tests/i18n.test.ts her t() çağrısının her dilde karşılığı olduğunu denetler.
 *
 * Dil modül değişkenidir. Dil değişince kök bileşen `key` ile yeniden kurulur; bu yüzden
 * modül düzeyindeki sabitlerde t() DOĞRUDAN çağrılmaz, getter veya fonksiyon kullanılır.
 */
export type Lang = 'tr' | 'en' | 'de' | 'fr' | 'es' | 'it' | 'pt';
/** Seçicide her dil kendi adıyla yazılır; çevrilmez. */
export const LANGUAGES: { id: Lang; name: string }[] = [
  { id: 'tr', name: 'Türkçe' }, { id: 'en', name: 'English' }, { id: 'de', name: 'Deutsch' }, { id: 'fr', name: 'Français' },
  { id: 'es', name: 'Español' }, { id: 'it', name: 'Italiano' }, { id: 'pt', name: 'Português' },
];
export const isLang = (x: unknown): x is Lang => LANGUAGES.some((l) => l.id === x);
/** Telefonun dil sırasına göre desteklenen ilk dil; hiçbiri yoksa İngilizce. */
export const bestLang = (codes: (string | null | undefined)[]): Lang => codes.find(isLang) ?? 'en';
/** Türkçe ve İngilizce dışındaki diller; bunların sözcükleri yalnızca o dil seçiliyken okunur. */
export type ExtraLang = Exclude<Lang, 'tr' | 'en'>;
export const EXTRA_LANGS: ExtraLang[] = ['de', 'fr', 'es', 'it', 'pt'];

const DICT: Record<Exclude<Lang, 'tr'>, Record<string, string>> = { en: EN, de: DE, fr: FR, es: ES, it: IT, pt: PT };
let lang: Lang = 'tr';
export const getLang = () => lang;
export const setLang = (l: Lang) => {
  lang = l;
};
export const isEn = () => lang === 'en';

export function t(tr: string, ...args: (string | number | null | undefined | false)[]) {
  const text = lang === 'tr' ? tr : (DICT[lang][tr] ?? EN[tr] ?? tr);
  return args.length ? text.replace(/\{(\d)\}/g, (_, i) => (args[i] === 0 ? '0' : String(args[i] || ''))) : text;
}
/** `work` içinde geçici olarak başka dilde çalışır (yalnızca eşzamanlı işler için). */
export function inLang<T>(l: Lang, work: () => T): T {
  const old = lang;
  lang = l;
  try {
    return work();
  } finally {
    lang = old;
  }
}
/** Seçili dildeki değer (veri kayıtları için). */
export const byLang = <T,>(values: Record<Lang, T>) => values[lang];
/** Türkçe/İngilizce dışındaki seçili dil; değilse null. */
export const extraLang = (): ExtraLang | null => (lang === 'tr' || lang === 'en' ? null : lang);
