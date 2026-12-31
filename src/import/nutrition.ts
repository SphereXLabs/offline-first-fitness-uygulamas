import { parseFood, parseFoods, splitFoods, sumItems, type FoodIndex, type FoodItem } from '@/domain/foods';
import { fold, lower, upper } from '@/domain/text';
import { t } from '@/i18n';
import { leadingWeekdays, num, tame } from './common';
import { lexicon } from './words';

export interface ParsedMeal { name: string; time: string | null; weekdays: number[]; text: string; items: FoodItem[] }
export interface ParsedNutrition {
  meals: ParsedMeal[];
  target: { kcal: number | null; protein: number | null; carbs: number | null; fat: number | null };
  ignored: string[];
}

const MEAL = new RegExp(
  '^(sabah kahvalt[ıi]s[ıi]|kahvalt[ıi]|sabah|ku[şs]luk|brunch|[öo][ğg]le(?:n)?(?: yeme[ğg]i| [öo][ğg][üu]n[üu])?|ak[şs]am(?: yeme[ğg]i| [öo][ğg][üu]n[üu])?|ikindi|gece(?: [öo][ğg][üu]n[üu])?|(?:\\d+\\.?\\s*)?ara(?: [öo][ğg][üu]n)?(?:\\s*[-#]?\\s*\\d(?!\\s*[\\p{L}\\d]))?|(?:\\d+\\.?\\s*)?[öo][ğg][üu]n(?:\\s*[-#]?\\s*\\d(?!\\s*[\\p{L}\\d]))?|antrenman(?:dan)? (?:[öo]ncesi|sonras[ıi]|[öo]nce|sonra)|yatmadan [öo]nce|yatarken|kalk[ıi]nca|uyan[ıi]nca|breakfast|lunch|dinner|supper|(?:morning |afternoon |evening )?snacks?(?:\\s*\\d(?!\\s*[\\p{L}\\d]))?|meal\\s*\\d|pre[- ]?workout(?: meal)?|post[- ]?workout(?: meal)?|before bed|bedtime'
  // Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce
  + '|(?:zweites |2\\. )?fr[üu]hst[üu]ck|mittagessen|mittags?|abendessen|abendbrot|abends?|(?:zwischen|sp[äa]t)mahlzeit|mahlzeit\\s*\\d|(?:vor|nach) dem (?:training|schlafen(?: ?gehen)?)'
  + '|petit[- ]d[ée]j(?:euner)?|d[ée]jeuner|d[îi]ner|souper|collation(?:\\s*\\d(?!\\s*[\\p{L}\\d]))?|go[ûu]ter|en-?cas|repas\\s*\\d|(?:avant|apr[èe]s) l[\'’]entra[îi]nement|avant (?:le coucher|de dormir)'
  + '|desayuno|almuerzo|comida(?:\\s*\\d(?!\\s*[\\p{L}\\d]))?|cena|merienda|media (?:ma[ñn]ana|tarde)|(?:pre|post)[- ]?entren(?:o|amiento)|(?:antes|despu[ée]s) de(?:l)? (?:entrenar|entrenamiento|entreno)|antes de (?:dormir|acostarse)'
  + '|colazione|pranzo|merenda|spuntino(?: (?:di )?(?:met[àa] )?(?:mattina|pomeriggio|pomeridiano|mattutino|serale))?(?:\\s*\\d(?!\\s*[\\p{L}\\d]))?|met[àa] (?:mattina|pomeriggio)|pasto\\s*\\d|(?:pre|post)[- ]?allenamento|(?:prima|dopo) (?:dell[\'’]|l[\'’])allenamento|prima di (?:dormire|coricarsi)'
  + '|caf[ée] da manh[ãa]|desjejum|pequeno[- ]almo[çc]o|almo[çc]o|lanche(?: da (?:manh[ãa]|tarde|noite))?(?:\\s*\\d(?!\\s*[\\p{L}\\d]))?|jantar|ceia|cola[çc][ãa]o|refei[çc][ãa]o\\s*\\d|(?:pr[ée]|p[óo]s)[- ]?treino|(?:antes|depois) do treino)(?![\\p{L}])',
  'iu',
);
const TIME = /(?:saat\s*)?\b([01]?\d|2[0-3])(?:[:.]|h)([0-5]\d)(?!\d)(?:\s*-\s*(?:[01]?\d|2[0-3])[:.][0-5]\d)?/i;
const NOTE = /^(not|notlar|note|notes|önemli|dikkat|öneri|öneriler|yasak|yasaklar|serbest|su tüketimi|günde|her gün|bol su|afiyet|kolay gelsin|haftada|sabah aç|tatlı yerine|adı|ad soyad|hasta|danışan|kilo|boy|tarih|diyetisyen|dyt|hinweise?|notizen|wichtig|anmerkungen|täglich|viel wasser|trinken|patient(?:in|e)?|gewicht|datum|remarques?|important|boire|buvez|notas?|importante|consejos?|beber|bebe|paciente|nutricionista|peso|fecha|consigli|bere|paziente|dietista|nutrizionista|dicas?|observaç(?:ão|ões)|obs|osservazioni|observaci(?:ón|ones)|beba|data)(?![\p{L}])/iu;
const DAY_TOTAL = /\b(gunluk|toplam|hedef|total|daily|target|goal|gunde|taglich|tagesziel|tagesbedarf|tagesgesamt|gesamt|ziel|pro tag|journalier|quotidien|par jour|objectif|diario|diaria|objetivo|al dia|totale|giornaliero|al giorno|obiettivo|por dia|meta)\b/;

const sentence = (s: string) => {
  const x = lower(s).trim();
  return upper(x.charAt(0)) + x.slice(1);
};
const words = (s: string) => fold(s).split(' ').filter(Boolean).length;

/** "Günlük: 2200 kcal, 160 g protein, 220 g karbonhidrat, 70 g yağ" */
function readTarget(line: string, target: ParsedNutrition['target']): boolean {
  const f = lower(line).replace(/(\d)[.](\d{3})(?!\d)/g, '$1$2');
  const grab = (word: string) => f.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(?:gr|g|gram)?\\s*(?:(?:de|di|d['’])\\s*)?(?:${word})(?!\\p{L})`, 'u'))?.[1] ?? f.match(new RegExp(`(?:${word})\\s*(?:hedefi|miktarı|alımı|ihtiyacı|intake)?\\s*[:=-]?\\s*(\\d+(?:[.,]\\d+)?)`, 'u'))?.[1];
  const kcal = f.match(/(\d{3,5})\s*(?:kcal|kkal|kalori|cal|calories|kalorien|calorías|calorias|calorie)(?!\p{L})/u)?.[1] ?? f.match(/(?:kalori|enerji|calories|energy|kalorien|energie|énergie|calorías|calorias|calorie|energía|energia)[^\d]{0,14}(\d{3,5})/)?.[1];
  const found = { kcal, protein: grab('protein|proteine|proteins|eiweiß|eiweiss|protéines?|proteínas?|proteinas?'), carbs: grab('karbonhidrat|karb|carbs?|carbohydrates?|kohlenhydrate|khs?|glucides|carbohidratos|hidratos(?: de carbono)?|carboidrati|carboidratos?'), fat: grab('yağ|fats?|fette?|lipides|graisses|grasas?|grassi|gorduras?') };
  const n = Object.values(found).filter(Boolean).length;
  const total = DAY_TOTAL.test(fold(line));
  // Tek makro ve "günlük" yoksa bu bir besin satırıdır ("30 g protein tozu", "1 yk yağ")
  if (!(total && n) && n < 2) return false;
  if (!total && words(line) > 12) return false;
  for (const k of ['kcal', 'protein', 'carbs', 'fat'] as const) if (found[k] && (total || target[k] == null)) target[k] = num(found[k]!);
  return true;
}

export function parseNutrition(text: string, index: FoodIndex): ParsedNutrition {
  const out: ParsedNutrition = { meals: [], target: { kcal: null, protein: null, carbs: null, fat: null }, ignored: [] };
  let weekdays: number[] = [];
  let meal: ParsedMeal | null = null;
  let notes = false;
  const push = (body: string, m: ParsedMeal) => {
    // "veya/ya da": ilki hesaba katılır, tamamı metin olarak saklanır
    const or = lexicon()?.or;
    const first = body.split(or ? new RegExp(`\\s(?:veya|ya da|yada|or|${or})\\s|\\s\\/\\s`, 'iu') : /\s(?:veya|ya da|yada|or)\s|\s\/\s/i)[0];
    m.text = [m.text, body].filter(Boolean).join('\n');
    m.items.push(...parseFoods(index, first).filter((x) => !(NOTE.test(x.raw) && !x.id)));
  };

  for (const raw of tame(text).replace(/[–—−]/g, '-').split('\n')) {
    let line = raw.replace(/\t+/g, '  ').trim().replace(/^[•·*▪►✓➤#\-]+\s*/, '');
    if (!/\p{L}{2}/u.test(line)) continue;
    const w = leadingWeekdays(line);
    if (w) {
      weekdays = w.days;
      meal = null;
      notes = false;
      line = w.rest;
      if (!line) continue;
    }
    if (readTarget(line, out.target)) continue;

    // Saat önde: "08:00 Kahvaltı", "12.30 - 2 yumurta"
    let time: string | null = null;
    const lead = line.match(new RegExp(`^${TIME.source}\\s*[-:)]*\\s*`, 'i'));
    if (lead) { time = `${lead[1].padStart(2, '0')}:${lead[2]}`; line = line.slice(lead[0].length); }
    const numbered = line.replace(/^\d{1,2}[)]\s*/, '');
    const m = numbered.match(MEAL);
    if (m) {
      let rest = numbered.slice(m[0].length);
      const inline = rest.match(TIME);
      if (inline && inline.index! < 8) { time ??= `${inline[1].padStart(2, '0')}:${inline[2]}`; rest = rest.slice(0, inline.index) + rest.slice(inline.index! + inline[0].length); }
      rest = rest.replace(/^[\s:()\-|]+/, '').trim();
      // "Öğün 1 (450 kcal)" gibi toplamlar atılır
      rest = rest.replace(/^~?\d{2,4}\s*k?cal\)?\s*:?/i, '').trim();
      notes = false;
      meal = { name: sentence(m[0]), time, weekdays, text: '', items: [] };
      out.meals.push(meal);
      if (/\p{L}{2}/u.test(rest)) push(rest, meal);
      continue;
    }
    if (NOTE.test(line)) { notes = true; out.ignored.push(raw.trim()); continue; }
    if (notes) { out.ignored.push(raw.trim()); continue; }
    if (time) {
      // Adı olmayan, saatli satır yeni öğündür
      meal = { name: t('{0} öğünü', time), time, weekdays, text: '', items: [] };
      out.meals.push(meal);
    }
    const item = parseFood(index, splitFoods(line)[0] ?? line);
    if (!meal || (item.id == null && !/\d/.test(line) && words(line) >= 3)) {
      if (!meal && item.id && /\d/.test(line)) {
        meal = { name: t('Öğün'), time: null, weekdays, text: '', items: [] };
        out.meals.push(meal);
      } else { out.ignored.push(raw.trim()); continue; }
    }
    push(line.replace(/^\d{1,2}[.)]\s+(?=\d|\p{L})/u, ''), meal);
  }
  out.meals = out.meals.filter((m) => m.items.length);
  return out;
}
export const mealTotals = (m: ParsedMeal) => sumItems(m.items);
