import { getLang, isEn } from '@/i18n';

const TR: Record<string, string> = { ı: 'i', İ: 'i', I: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g', ü: 'u', Ü: 'u', ö: 'o', Ö: 'o', ç: 'c', Ç: 'c' };

const LIGATURE: Record<string, string> = { ß: 'ss', ẞ: 'ss', œ: 'oe', Œ: 'oe', æ: 'ae', Æ: 'ae', ø: 'o', Ø: 'o' };
/** "é" → "e", "ß" → "ss". Yalnızca gerektiğinde çalışır: metinlerin çoğu düz harflidir. */
const plain = (s: string) => (/[^\x00-\x7f]/.test(s) ? s.replace(/[ßẞœŒæÆøØ]/g, (c) => LIGATURE[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s);

/** Aksanlı harften ve büyük/küçük harften bağımsız arama anahtarı. */
export const fold = (s: string) =>
  plain(s.replace(/[ıİIşŞğĞüÜöÖçÇ]/g, (c) => TR[c])).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** "72,5" → 72.5 · boş/geçersiz → null. Negatif değer hiçbir alanda anlamlı değil. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  return Number.isFinite(Number(t)) ? Number(t) : null;
}

export const parseInteger = (s: string): number | null => {
  const n = parseNum(s);
  return n == null ? null : Math.round(n);
};

const local = (s: string) => (isEn() ? s : s.replace('.', ','));
/** 72.5 → "72,5" (yalnızca İngilizcede "72.5") · 80 → "80" · null → "" */
export const fmtNum = (n: number | null | undefined, digits = 2) =>
  n == null ? '' : local(String(Number(n.toFixed(digits))));

/** Düzenleme alanı için: yuvarlamaz, girilen değeri aynen geri verir. */
export const editNum = (n: number | null | undefined) => (n == null ? '' : local(String(n)));

/** Seçili dile göre harf büyütme/küçültme: Türkçede I→ı, ötekilerde I→i. */
const locale = () => (getLang() === 'tr' ? 'tr' : 'en');
export const lower = (s: string) => s.toLocaleLowerCase(locale());
export const upper = (s: string) => s.toLocaleUpperCase(locale());
