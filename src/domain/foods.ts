import FOODS_JSON from '@assets/data/foods.json';
import { extraLang, getLang, type ExtraLang } from '@/i18n';
import { nearly } from './exerciseMatch';
import { FOOD_NAMES_INTL } from './foodNames';
import { FOOD_WORDS } from './foodWords';
import { lazyRecord } from './lazy';
import { fold } from './text';
import { umlauts } from './umlauts';

/** Besin tablosu: USDA FoodData Central (CC0) + tariflerden hesaplanan Türk yemekleri (est). Değerler 100 g içindir. */
export type Unit = 'portion' | 'piece' | 'slice' | 'tbsp' | 'tsp' | 'glass' | 'bowl' | 'cup' | 'can' | 'handful' | 'scoop' | 'leaf' | 'plate';
export interface Food {
  id: string;
  tr: string;
  en: string;
  al: string[];
  /** kcal, protein, karbonhidrat, yağ (, lif) */
  n: number[];
  u: Partial<Record<Unit, number>>;
  est?: 1;
}
export interface FoodItem {
  /** Yazıldığı gibi */
  raw: string;
  id: string | null;
  name: string;
  g: number;
  /** Gram yazılmamış; ev ölçüsünden tahmin edildi */
  approx: boolean;
  /** 100 g değerleri kopyalanır: tablo değişse de eski kayıt değişmez */
  n: [number, number, number, number];
  /** Eşleşme zayıf, kontrol edilmeli */
  unsure?: boolean;
}

/** Yedekten gelen kayıt için biçim denetimi */
export const isFoodItem = (x: unknown): x is FoodItem => {
  const i = x as FoodItem | null;
  return !!i && typeof i === 'object' && typeof i.name === 'string' && Number.isFinite(i.g) && Array.isArray(i.n) && i.n.length === 4 && i.n.every(Number.isFinite);
};

export const FOODS = FOODS_JSON as unknown as Food[];
const BY_ID = new Map(FOODS.map((f) => [f.id, f]));
export const foodById = (id: string | null | undefined) => (id ? BY_ID.get(id) : undefined);
/** Seçili dildeki adlar: ilki görünen ad. Kullanıcının kendi besininde yoktur. */
const intlNames = (f: Food) => {
  const l = extraLang();
  return l && Object.hasOwn(FOOD_NAMES_INTL[l], f.id) ? FOOD_NAMES_INTL[l][f.id] : null;
};
export const foodName = (f: Food) => intlNames(f)?.[0] ?? (getLang() === 'tr' ? f.tr : f.en);

export const customFood = (f: { id: number; name: string; kcal: number; protein: number; carbs: number; fat: number; piece_g: number | null }): Food => ({
  id: `custom:${f.id}`, tr: f.name, en: f.name, al: [], n: [f.kcal, f.protein, f.carbs, f.fat], u: f.piece_g ? { piece: f.piece_g, portion: f.piece_g } : {},
});

// ── Ad eşleştirme ───────────────────────────────────────────────────────────
const SYN: Record<string, string> = {
  yogurdu: 'yogurt', yogurtlu: 'yogurt', yumurtasi: 'yumurta', eggs: 'egg', potatoes: 'potato', tomatoes: 'tomato', cig: 'cig', izgarada: 'izgara', haslama: 'haslanmis', yulafi: 'yulaf', ekmegi: 'ekmek', peyniri: 'peynir', corbasi: 'corba', corbasindan: 'corba', salatasi: 'salata', pilavi: 'pilav', pilavdan: 'pilav', makarnasi: 'makarna', yagi: 'yag', gogusu: 'gogus', gogsu: 'gogus', gogsunden: 'gogus', eti: 'et', dolmasi: 'dolma', sarmasi: 'sarma', suyu: 'su', ezmesi: 'ezme', fistigi: 'fistik', yemegi: 'yemek', baligi: 'balik', koftesi: 'kofte', kebabi: 'kebap', kebab: 'kebap', tatlisi: 'tatli', breasts: 'breast', thighs: 'thigh', almonds: 'almond', walnuts: 'walnut',
};
const NOISE = new Set(['ve', 'ile', 'with', 'of', 'the', 'a', 'an', 'az', 'biraz', 'some', 'taze', 'fresh', 'yarim', 'yagli', 'yagsiz', 'tuzsuz', 'baharatli', 'sade', 'orta', 'buyuk', 'kucuk', 'boy', 'medium', 'large', 'small', 'tam', 'pismis', 'cooked', 'plain', 'organik', 'ev', 'yapimi']);
const NOISE_OF = lazyRecord(Object.fromEntries(Object.entries(FOOD_WORDS).map(([l, w]) => [l, () => new Set([...NOISE, ...w.noise.split(' ')])])) as Record<ExtraLang, () => Set<string>>);
const noise = () => { const l = extraLang(); return l ? NOISE_OF[l] : NOISE; };
const toks = (s: string) => fold(s).split(' ').filter(Boolean).map((w) => SYN[w] ?? w);

/** Türkçe ek farkı: "yumurtalı"/"yumurta", "mercimekli"/"mercimek" */
const stemEq = (a: string, b: string) => {
  if (a === b) return 1;
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  if (s.length >= 4 && l.startsWith(s) && l.length - s.length <= 4) return 0.9;
  if (s.length >= 4 && l.length - s.length <= 3 && l.startsWith(s.slice(0, -1)) && /[kg]$/.test(s)) return 0.85;
  return s.length >= 5 && nearly(a, b) ? 0.8 : 0;
};
interface Alias { food: Food; words: string[]; key: string; main: boolean }
export interface FoodIndex { aliases: Alias[]; exact: Map<string, Food>; freq: Map<string, number>; total: number }

export function buildFoodIndex(custom: Food[] = []): FoodIndex {
  const aliases: Alias[] = [];
  const exact = new Map<string, Food>();
  // Aynı yazılış başka dilde başka besinse seçili dil kazanır: "burro" İtalyancada tereyağıdır
  for (const food of FOODS) for (const n of intlNames(food) ?? []) for (const key of [toks(n).join(' '), toks(n.replace(/\(.*?\)/g, '')).join(' ')]) if (key && !exact.has(key)) exact.set(key, food);
  for (const food of custom) exact.set(toks(food.tr).join(' '), food);
  for (const food of [...custom, ...FOODS]) {
    const own = intlNames(food) ?? [];
    // Seçili dilin adları önce gelir; Türkçe ve İngilizce her dilde okunur
    [food.tr, food.en, food.tr.replace(/\(.*?\)/g, ''), food.en.replace(/\(.*?\)/g, ''), ...own.flatMap((n) => [n, n.replace(/\(.*?\)/g, '')]), ...food.al].forEach((name, i) => {
      const words = toks(name);
      const key = words.join(' ');
      if (!key) return;
      if (!exact.has(key)) exact.set(key, food);
      aliases.push({ food, words: [...new Set(words)], key, main: i < 4 + own.length * 2 });
    });
  }
  const freq = new Map<string, number>();
  for (const a of aliases) for (const w of a.words) freq.set(w, (freq.get(w) ?? 0) + 1);
  return { aliases, exact, freq, total: aliases.length };
}

export interface FoodMatch { food: Food; score: number }
export function matchFood(index: FoodIndex, name: string, limit = 6): FoodMatch[] {
  const all = toks(name);
  const NOISE = noise();
  const hit = index.exact.get(all.join(' '));
  const words = all.filter((w) => !NOISE.has(w));
  if (!words.length) return hit ? [{ food: hit, score: 1 }] : [];
  const near = hit ?? index.exact.get(words.join(' '));
  const weight = (w: string) => Math.log(1 + index.total / ((index.freq.get(w) ?? 0) + 1));
  const total = words.reduce((n, w) => n + weight(w), 0);
  const best = new Map<Food, number>();
  if (near) best.set(near, 1);
  for (const a of index.aliases) {
    let common = 0;
    let own = 0;
    for (const w of a.words) {
      const v = weight(w);
      if (!NOISE.has(w)) own += v;
      let eq = 0;
      for (const x of words) eq = Math.max(eq, stemEq(x, w));
      common += v * eq;
    }
    if (!common) continue;
    const score = Math.min(0.97, common / Math.max(total + own - common, own, total));
    if (score > (best.get(a.food) ?? 0)) best.set(a.food, score);
  }
  return [...best].map(([food, score]) => ({ food, score })).sort((a, b) => b.score - a.score).slice(0, limit);
}

// ── Miktar ──────────────────────────────────────────────────────────────────
const UNIT_WORDS: [Unit | 'g' | 'kg' | 'ml' | 'cl' | 'l' | 'oz' | 'lb' | 'smallglass' | 'dessert' | 'ladle', string][] = [
  ['kg', 'kg|kilo|kilogram'], ['g', 'gr|g|gram|grams|gramlık|gr\\.'], ['ml', 'ml|mililitre'], ['cl', 'cl'], ['l', 'lt|litre|liter|l'], ['oz', 'oz|ounces?'], ['lb', 'lbs?|pounds?'],
  ['tbsp', 'yemek kaşığı|yemek kasigi|y\\.?\\s?kaşığı|yk|tbsp|tablespoons?|çorba kaşığı|kaşık|kasik'], ['dessert', 'tatlı kaşığı|tatli kasigi'], ['tsp', 'çay kaşığı|cay kasigi|çk|tsp|teaspoons?|tatlı k\\.'],
  ['smallglass', 'çay bardağı|cay bardagi'], ['glass', 'su bardağı|su bardagi|bardak|bardağı|sb|glass(?:es)?'], ['cup', 'fincan|cups?|kupa'], ['bowl', 'kase|kâse|kasesi|bowls?|çanak'], ['ladle', 'kepçe|kepce|ladles?'],
  ['plate', 'tabak|tabağı|plates?'], ['portion', 'porsiyon|porsion|portion|servings?|porsiyonluk'], ['slice', 'dilim|dilimi|slices?'], ['piece', 'adet|tane|ad\\.|pieces?|pcs?|tanesi'], ['can', 'kutu|cans?|teneke|şişe|sise|bottles?'], ['handful', 'avuç|avuc|handfuls?'], ['scoop', 'ölçek|olcek|scoops?|servis kaşığı'], ['leaf', 'yaprak|leaves|leaf'],
];
const NUM_WORDS: Record<string, number> = { yarım: 0.5, yarim: 0.5, half: 0.5, çeyrek: 0.25, ceyrek: 0.25, quarter: 0.25, bir: 1, one: 1, a: 1, an: 1, iki: 2, two: 2, üç: 3, uc: 3, three: 3, dört: 4, dort: 4, four: 4, beş: 5, bes: 5, five: 5, altı: 6, six: 6, buçuk: 0.5 };
// "%" önündeki sayı miktar değil yağ oranıdır; "bir" ile başlayan Almanca "Birne" gibi sözcükler sayı değildir
const NUM_BASE = '(?!\\d+(?:[.,]\\d+)?\\s*%)(?:\\d+\\s+1\\/2|\\d+\\s*½|½|¼|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?(?:\\s*-\\s*\\d+(?:[.,]\\d+)?)?)|(?:yarım(?! ya[ğg])|yarim(?! ya[ğg])|half|çeyrek|ceyrek|quarter|bir buçuk|bir|one|an?|iki|two|üç|uc|three|dört|dort|four|beş|five|altı|six)(?!\\p{L})';
const SIZE = 'büyük|küçük|orta|dolu|silme|tepeleme|heaped|large|small|medium';
type UnitWord = (typeof UNIT_WORDS)[number];
interface Lexicon { units: UnitWord[]; qty: RegExp; word: RegExp; of: RegExp; split: RegExp; water: RegExp; glue: RegExp | null; pair: RegExp | null }
const esc = (s: string) => s.replace(/ /g, '\\s');
const byLength = (words: string[]) => [...words].sort((a, b) => b.length - a.length).join('|');
/** Seçili dilin ölçü ve sayı sözcükleriyle kurulmuş kalıplar; Türkçe ve İngilizcesi hep içindedir. */
function buildLexicon(l: ExtraLang | null): Lexicon {
  const x = l && FOOD_WORDS[l];
  // Dilin kendi ölçüleri önce denenir: "cuillère à café", "cuillère"den uzundur
  const own = x ? (['dessert', 'tsp', 'tbsp', 'plate', 'portion', 'slice', 'piece', 'can', 'handful', 'scoop', 'leaf', 'ladle', 'bowl', 'cup', 'glass'] as const).flatMap((u): UnitWord[] => (x.units[u] ? [[u, x.units[u]]] : [])) : [];
  const units = [...own, ...UNIT_WORDS];
  const numbers = x ? byLength(Object.keys(x.numbers).map(esc)) : '';
  // "a l'huile" bir litre değildir; "au four" İngilizce dört değildir
  const num = `(${x ? (l === 'fr' ? NUM_BASE.replace('|four|', '|') : NUM_BASE).replace('|an?|', "|a(?!\\s*l['’\\s])|an|") : NUM_BASE}${numbers ? `|(?:${numbers})(?![\\p{L}-])` : ''})`;
  const split = new RegExp(`[\\n;,+•]|\\s&\\s|\\s(?:ve|and|yanında|artı|plus${x ? `|${x.and}` : ''})\\s(?!(?:az|çok)\\b)`, 'iu');
  // Adının içinde bağlaç veya virgül olan besinler ("Fish and chips", "Café com leite") bölünmez
  const joined = [...new Set(FOODS.flatMap((f) => [f.tr, f.en, ...f.al, ...((l && FOOD_NAMES_INTL[l][f.id]) || [])]).flatMap((n) => [n, n.replace(/\s*\(.*?\)/g, '')]))].filter((n) => split.test(n));
  const of = ['dolusu', 'of', ...(x ? [x.of] : [])].join('|');
  return {
    units,
    qty: new RegExp(`(?<![\\p{L}\\d])${num}\\s*(?:x\\s*)?(?:(?:${SIZE}${x ? `|${x.size}` : ''})\\s+)?(?:(?:${units.map(([, w]) => `(${w})`).join('|')})(?![\\p{L}]))?`, 'giu'),
    word: new RegExp(`^(?:yarım|yarim|half|çeyrek|bir|iki|üç|dört|beş|altı|one|two|three|four|five|six${numbers ? `|(?:${numbers})(?![\\p{L}])` : ''})`, 'iu'),
    of: new RegExp(`^\\s*(?:${of})(?:\\s+|['’]\\s*)`, 'iu'),
    split,
    pair: x?.pair ? new RegExp(`\\s(?:${x.pair})\\s`, 'iu') : null,
    glue: joined.length ? new RegExp(`(?<!\\p{L})(?:${joined.sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|')})(?!\\p{L})`, 'giu') : null,
    water: new RegExp(`^(?:[\\d.,\\s-]*(?:su bardağı|bardak|litre|litros?|litri|liter|lt|l|ml|cl|glass(?:es)?(?: of)?|cups?(?: of)?${x ? `|(?:${[x.units.glass, x.units.cup, x.units.can].filter(Boolean).join('|')})` : ''})?\\s*)(?:(?:${of})(?:\\s+|['’]\\s*))?(?:su|water|maden suyu|soda|sparkling water${x ? `|${x.water}` : ''})(?:\\s+iç\\p{L}*)?$`, 'iu'),
  };
}
const lexicons = new Map<ExtraLang | null, Lexicon>();
function lexicon(): Lexicon {
  const l = extraLang();
  if (!lexicons.has(l)) lexicons.set(l, buildLexicon(l));
  return lexicons.get(l)!;
}
/** Yanlış okunan "250000 g" toplamları bozmasın */
const MAX_G = 10_000;
const DEFAULT_G: Record<Unit, number> = { portion: 150, piece: 100, slice: 30, tbsp: 15, tsp: 5, glass: 200, bowl: 250, cup: 200, can: 330, handful: 30, scoop: 30, leaf: 5, plate: 250 };

function toNumber(s: string): number {
  const x = s.toLowerCase().trim();
  if (x === '½') return 0.5;
  if (x === '¼') return 0.25;
  if (x === 'bir buçuk') return 1.5;
  const mixed = x.match(/^(\d+)\s*(?:½|1\/2)$/);
  if (mixed) return Number(mixed[1]) + 0.5;
  const frac = x.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / (Number(frac[2]) || 1);
  const range = x.match(/^([\d.,]+)\s*-\s*([\d.,]+)$/);
  if (range) return (Number(range[1].replace(',', '.')) + Number(range[2].replace(',', '.'))) / 2;
  const l = extraLang();
  return NUM_WORDS[x] ?? (l ? FOOD_WORDS[l].numbers[x.replace(/\s+/g, ' ')] : undefined) ?? Number(x.replace(',', '.'));
}

interface Qty { n: number; unit: (typeof UNIT_WORDS)[number][0] | null; at: number; len: number }
function quantities(s: string): Qty[] {
  const { qty, units, word } = lexicon();
  return [...s.matchAll(qty)].map((m) => {
    const u = units.findIndex((_, i) => m[i + 2] != null);
    return { n: toNumber(m[1]), unit: u < 0 ? null : units[u][0], at: m.index, len: m[0].length };
  }).filter((q) => q.unit || /\d|½|¼/.test(s.slice(q.at, q.at + q.len)) || word.test(s.slice(q.at)));
}

export function gramsFor(food: Food | null, q: { n: number; unit: Qty['unit'] } | null): { g: number; approx: boolean } {
  const u: Food['u'] = food?.u ?? {};
  const one = u.piece ?? u.portion ?? u.slice ?? DEFAULT_G.piece;
  if (!q) return { g: u.portion ?? u.piece ?? DEFAULT_G.portion, approx: true };
  const { n, unit } = q;
  switch (unit) {
    case 'g': case 'ml': return { g: n, approx: false };
    case 'kg': case 'l': return { g: n * 1000, approx: false };
    case 'cl': return { g: n * 10, approx: false };
    case 'oz': return { g: n * 28.35, approx: false };
    case 'lb': return { g: n * 453.6, approx: false };
    case null: return n >= 20 ? { g: n, approx: false } : { g: n * one, approx: true };
    case 'smallglass': return { g: n * (u.glass ? u.glass / 2 : 100), approx: true };
    case 'dessert': return { g: n * (u.tbsp ? u.tbsp * 0.67 : 10), approx: true };
    case 'ladle': return { g: n * 100, approx: true };
    case 'plate': return { g: n * (u.plate ?? u.portion ?? DEFAULT_G.plate), approx: true };
    case 'portion': return { g: n * (u.portion ?? u.piece ?? DEFAULT_G.portion), approx: true };
    case 'can': return { g: n * (u.can ?? DEFAULT_G.can), approx: true };
    default: return { g: n * (u[unit] ?? DEFAULT_G[unit]), approx: true };
  }
}

export const makeItem = (food: Food, g: number, raw = foodName(food), approx = false): FoodItem => ({ raw, id: food.id, name: foodName(food), g: Math.round(g), approx, n: food.n.slice(0, 4) as FoodItem['n'] });

/** "250 gr tavuk göğsü, 1 tabak pilav ve ayran" → besinler. */
export function splitFoods(text: string): string[] {
  const { split, glue } = lexicon();
  const clean = umlauts(text).replace(/[–—−]/g, '-').replace(/\u00a0/g, ' ');
  return (glue ? clean.replace(glue, (m) => m.replace(/\s+/g, '\u0003').replace(/,/g, '\u0002')) : clean)
    .replace(/(\d),(\d)/g, '$1\u0002$2') // ondalık virgül
    .split(split)
    .map((x) => x.replace(/\u0002/g, ',').replace(/\u0003/g, ' ').replace(/^[\s\-*.:/]+|[\s\-*:/]+$/g, '').trim())
    .filter((x) => /\p{L}{2}/u.test(x));
}

export function parseFood(index: FoodIndex, part: string): FoodItem {
  // "tavuk göğsü (250 g)": parantezdeki gram her şeyden önce gelir
  const s = part.replace(/[()[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  const all = quantities(s);
  const weighed = all.find((q) => q.unit && ['g', 'kg', 'ml', 'l', 'cl', 'oz', 'lb'].includes(q.unit));
  const count = all.find((q) => q !== weighed && !['g', 'kg', 'ml', 'l', 'cl'].includes(q.unit ?? ''));
  // "2 x 100 g", "2 adet 60 g köfte" → çarp; "1 tabak (200 g) pilav" → 200 g
  const between = weighed && count && count.at < weighed.at ? s.slice(count.at + count.len, weighed.at).trim() : null;
  const times = weighed && count && between === '' && (count.unit === 'piece' || count.unit === null) ? count.n : 1;
  let name = s;
  for (const q of [...all].sort((a, b) => b.at - a.at)) if (q === weighed || q === count) name = `${name.slice(0, q.at)} ${name.slice(q.at + q.len)}`;
  name = name.replace(/^\s*(?:'?[lL][ıiuü]k)\b/u, '').replace(lexicon().of, '').replace(/\s+/g, ' ').trim();
  const [best] = matchFood(index, name || s, 1);
  const ok = best && best.score >= 0.34 ? best : null;
  const { g: grams, approx } = gramsFor(ok?.food ?? null, weighed ? { n: weighed.n * times, unit: weighed.unit } : (count ?? null));
  const g = Math.min(grams, MAX_G);
  if (!ok) return { raw: part, id: null, name: name || part, g: Math.round(g), approx, n: [0, 0, 0, 0], unsure: true };
  return { ...makeItem(ok.food, g, part, approx), ...(ok.score < 0.6 ? { unsure: true } : {}) };
}
/** Parantez içindeki ayrı besini de okur: "salata (1 yk zeytinyağı)" → ikisi; "shake (30 g whey)" → yalnız whey */
function parsePart(index: FoodIndex, part: string): FoodItem[] {
  if (lexicon().water.test(part.trim())) return [];
  const m = part.match(/^(.+?)\(([^()]*\d[^()]*\p{L}{3}[^()]*)\)\s*$/u);
  if (m) {
    const inner = parseFood(index, m[2].trim());
    if (inner.id && !inner.unsure) {
      const outer = parseFood(index, m[1].trim());
      return !outer.id || outer.id === inner.id ? [{ ...inner, raw: part }] : [outer, inner];
    }
  }
  const { pair } = lexicon();
  if (pair?.test(part)) {
    // "pollo con arroz" iki besindir; "Hähnchen mit Gemüse" gibi kayıtlı bir yemekse tektir
    const plain = part.replace(lexicon().qty, ' ').trim().replace(lexicon().of, '');
    const [best] = matchFood(index, plain, 1);
    const sides = part.split(pair).map((x) => parseFood(index, x));
    if (!(best?.score === 1) && sides.length > 1 && sides.every((x) => x.id && !x.unsure) && new Set(sides.map((x) => x.id)).size === sides.length) return sides;
  }
  return [parseFood(index, part)];
}
export const parseFoods = (index: FoodIndex, text: string) => splitFoods(text).flatMap((p) => parsePart(index, p));

export const itemMacros = (i: FoodItem) => ({ kcal: (i.n[0] * i.g) / 100, protein: (i.n[1] * i.g) / 100, carbs: (i.n[2] * i.g) / 100, fat: (i.n[3] * i.g) / 100 });
const r1 = (n: number) => Math.round(n * 10) / 10;
export function sumItems(items: FoodItem[]) {
  const t = items.map(itemMacros).reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }), { kcal: 0, protein: 0, carbs: 0, fat: 0 });
  return { kcal: Math.round(t.kcal), protein: r1(t.protein), carbs: r1(t.carbs), fat: r1(t.fat) };
}
