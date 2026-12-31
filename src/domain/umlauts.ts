import { getLang } from '@/i18n';

/**
 * Almanca noktasız yazılış: "Saetze" → "Sätze", "Ruecken" → "Rücken".
 * Her "ae/oe/ue" çevrilmez ("Toe Touch", "neue", "aerob"); yalnızca listelerde geçen kökler.
 * tests/intl.test.ts bütün Almanca ad tablolarının bu yazılışla da okunduğunu denetler.
 */
const STEMS =
  // hareket ve antrenman
  'saetz durchgaeng drueck rueck schraeg ueber uebung hueft gesaess koerper guertel aeusser staerk laeuf stuetz spruen waerts waerm hoeh laeng fuer waehrend groess gewoehn fuess erhoeh zuege zuegig rumaen haeng geraet ' +
  // besin
  'kaes huetten koernig getraenk saeft gebaeck haehn huehn broet gemues nuess kuerb moehr suess sueß muesli loeffel stueck gruen aepfel fluegel doener schuessel glaes haelft daempf geroest gefuell kloess kloeß knoedel spaetzl kraeuter ruehr wuerst rueben wuerfel raeucher fluessig gewuerz doerr fituere tuerk koeft baellchen dueruem boerek goezleme blaett puere huenkar kuenefe ' +
  // tahlil ve zaman
  'haemo haemato saeure nuechtern maennlich kapazitaet saettigung schilddrues taeglich woechentlich maerz fuenf zwoelf frueh spaet';
let re: RegExp | undefined;
const UM: Record<string, string> = { ae: 'ä', oe: 'ö', ue: 'ü', Ae: 'Ä', Oe: 'Ö', Ue: 'Ü', AE: 'Ä', OE: 'Ö', UE: 'Ü' };
export function umlauts(s: string) {
  if (getLang() !== 'de' || !/[aou]e/i.test(s)) return s;
  re ??= new RegExp(`${STEMS.split(' ').sort((a, b) => b.length - a.length).join('|')}|oele?n?(?!\\p{L})`, 'giu');
  return s.replace(re, (w) => w.replace(/[aou]e/gi, (v) => UM[v] ?? v));
}
