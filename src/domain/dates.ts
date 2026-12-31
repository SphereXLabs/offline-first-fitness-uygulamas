import { getLang, t, type Lang } from '@/i18n';

const pad = (n: number) => String(n).padStart(2, '0');
const list = (s: string) => s.split(' ');
const MONTHS: Record<Lang, string[]> = {
  tr: list('Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'),
  en: list('January February March April May June July August September October November December'),
  de: list('Januar Februar März April Mai Juni Juli August September Oktober November Dezember'),
  fr: list('janvier février mars avril mai juin juillet août septembre octobre novembre décembre'),
  es: list('enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'),
  it: list('gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'),
  pt: list('janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'),
};
/** İlk üç harfi ayırt etmeyen Fransızca ay adları (juin/juillet) için */
const MONTHS_FR = list('janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.');
/** Pazartesi = 0 */
const DAYS: Record<Lang, string[]> = {
  tr: list('Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi Pazar'),
  en: list('Monday Tuesday Wednesday Thursday Friday Saturday Sunday'),
  de: list('Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag'),
  fr: list('Lundi Mardi Mercredi Jeudi Vendredi Samedi Dimanche'),
  es: list('Lunes Martes Miércoles Jueves Viernes Sábado Domingo'),
  it: list('Lunedì Martedì Mercoledì Giovedì Venerdì Sabato Domenica'),
  pt: list('Segunda-feira Terça-feira Quarta-feira Quinta-feira Sexta-feira Sábado Domingo'),
};
const DAYS_SHORT: Record<Lang, string[]> = {
  tr: list('Pzt Sal Çar Per Cum Cmt Paz'), en: list('Mon Tue Wed Thu Fri Sat Sun'), de: list('Mo Di Mi Do Fr Sa So'), fr: list('Lun Mar Mer Jeu Ven Sam Dim'),
  es: list('Lun Mar Mié Jue Vie Sáb Dom'), it: list('Lun Mar Mer Gio Ven Sab Dom'), pt: list('Seg Ter Qua Qui Sex Sáb Dom'),
};
const month = (d: Date) => MONTHS[getLang()][d.getMonth()];
/** "12 Mart", "12. März", "12 de marzo" */
const dayMonth = (d: Date) => {
  const l = getLang();
  return `${d.getDate()}${l === 'de' ? '.' : l === 'es' || l === 'pt' ? ' de' : ''} ${month(d)}`;
};
export const weekdayName = (i: number) => DAYS[getLang()][i];
export const weekdayShort = (i: number) => DAYS_SHORT[getLang()][i];
export const weekdayOf = (day: string) => (fromDay(day).getDay() + 6) % 7;

/** Yerel takvim günü. toISOString kullanılmaz: gece yarısından sonra bir önceki güne kayardı. */
export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDay(new Date());
export const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fromDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (day: string, n: number) => {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
};

export const fmtDay = (day: string) => {
  const d = fromDay(day);
  return `${dayMonth(d)}${/^(es|pt)$/.test(getLang()) ? ' de' : ''} ${d.getFullYear()}`;
};
export const fmtShort = (day: string) => {
  const d = fromDay(day);
  return `${d.getDate()}${getLang() === 'de' ? '.' : ''} ${getLang() === 'fr' ? MONTHS_FR[d.getMonth()] : month(d).slice(0, 3)}`;
};
export const fmtLong = (day: string) => {
  const d = fromDay(day);
  const name = weekdayName(weekdayOf(day));
  return /^(tr|en)$/.test(getLang()) ? `${dayMonth(d)}, ${name}` : `${name}, ${dayMonth(d)}`;
};
export const relativeDay = (day: string, ref = today()) =>
  day === ref ? t('Bugün') : day === addDays(ref, -1) ? t('Dün') : day === addDays(ref, 1) ? t('Yarın') : fmtDay(day);

/** "5.3.2026", "05/03/2026" → "2026-03-05"; olmayan tarih → null */
export function parseDay(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  return date.getMonth() === mo - 1 && date.getDate() === d && y >= 1900 ? toDay(date) : null;
}
export const dayToInput = (day: string) => day.split('-').reverse().join('.');

/** "7:5" geçersiz, "7:05" ve "0705" geçerli */
export function parseTime(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})[:.]?(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${pad(Number(m[1]))}:${m[2]}`;
}

export const fmtClock = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  return h ? `${h}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
};
