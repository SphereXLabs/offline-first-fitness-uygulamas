import { fold } from '@/domain/text';
import { umlauts } from '@/domain/umlauts';
import { extraLang } from '@/i18n';
import { lexicon } from './words';

/** Bir belge bundan uzun olamaz (yaklaşık 40 dolu sayfa); uzunu ekranda reddedilir. */
export const MAX_TEXT = 100_000;
const MAX_LINES = 1500;
export const tooLong = (s: string) => s.length > MAX_TEXT || s.split('\n', MAX_LINES + 1).length > MAX_LINES;
/**
 * Okuyuculara giren her metin buradan geçer. Uzun boşluk dizileri ve dev satırlar, kalıp eşleştirmeyi
 * dakikalarca meşgul edip uygulamayı kilitleyebilir (ReDoS); sütun ayıran boşluklar korunur.
 * 15 basamaktan uzun sayılar da kısaltılır: sonsuza taşıp kayıtları bozamazlar.
 */
export const tame = (s: string) =>
  umlauts(s.slice(0, MAX_TEXT)).replace(/\d{16,}/g, (x) => x.slice(0, 15)).replace(/ {4,}/g, '   ').replace(/[^\S\n]{4,}/g, (x) => (x.includes('\t') ? '\t' : '   ')).split('\n', MAX_LINES).map((l) => l.slice(0, 1500)).join('\n');

const WEEKDAYS: Record<string, number> = {
  pazartesi: 0, sali: 1, carsamba: 2, persembe: 3, cuma: 4, cumartesi: 5, pazar: 6, pzt: 0, pts: 0, sal: 1, car: 2, per: 3, cum: 4, cmt: 5, cts: 5, paz: 6,
  monday: 0, tuesday: 1, wednesday: 2, thursday: 3, friday: 4, saturday: 5, sunday: 6, mon: 0, tue: 1, tues: 1, wed: 2, thu: 3, thur: 3, thurs: 3, fri: 4, sat: 5, sun: 6,
};
const TR_SHORT = new Set(['pzt', 'pts', 'sal', 'car', 'per', 'cum', 'cmt', 'cts', 'paz']);
/** Gün adı → 0–6. Seçili dilin adları önce gelir; Türkçe kısaltmalar başka dilde sözcük olabilir ("sal", "per"). */
function weekday(key: string): number | undefined {
  const x = lexicon();
  if (x && Object.hasOwn(x.days, key)) return x.days[key];
  if (extraLang() && TR_SHORT.has(key)) return undefined;
  return Object.hasOwn(WEEKDAYS, key) ? WEEKDAYS[key] : undefined;
}
const DAY_WORD = new Set(['gunu', 'gun', 'gunleri', 'day', 've', 'and', 'gunler', 'days']);

/** Satır başındaki gün adlarını ayırır: "Pazartesi - Perşembe: Göğüs" → { days: [0,3], rest: 'Göğüs' } */
export function leadingWeekdays(line: string): { days: number[]; rest: string } | null {
  const days: number[] = [];
  let rest = line.trim().replace(/^[#*•\-–\s]+/, '');
  for (;;) {
    const m = rest.match(/^([\p{L}]+)\.?/u);
    const key = m && fold(m[1]);
    const day = key ? weekday(key) : undefined;
    if (key && day != null && (key.length > 3 || days.length || /^[\p{L}]+\.?\s*([:\-–/,|\t]|$)/u.test(rest))) days.push(day);
    else if (!(key && days.length && (DAY_WORD.has(key) || lexicon()?.dayWords.includes(key)))) break;
    rest = rest.slice(m![0].length).replace(/^[\s:/,&+|\-–()]+/, '');
  }
  return days.length ? { days: [...new Set(days)], rest: rest.replace(/[)\s:]+$/, '').trim() } : null;
}

export const num = (s: string) => Number(s.replace(',', '.'));

/** Rakam/harf karışmaları OCR'da sık: "4xl0", "3 x l2", "I0-12". Yalnızca sayı bağlamında düzeltilir. */
export const fixDigits = (s: string) =>
  s
    .replace(/[×✕✖хХ]/g, 'x').replace(/[–—−]/g, '-').replace(/\u00a0/g, ' ')
    .replace(/(?<=\d)[lI|](?=\d|\b)/g, '1').replace(/(?<=\d)[oO](?=\d|\b(?! ?z))/g, '0')
    .replace(/(?<=\d\s?[xX*]\s?)[lI|](?=[\dOo])/g, '1').replace(/(?<=[xX*]\s?1)[oO]\b/g, '0');
