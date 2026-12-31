import type { Phase } from '@/domain/labels';
import { matchExercise, SURE, tokens, type MatchIndex } from '@/domain/exerciseMatch';
import { weekdayName } from '@/domain/dates';
import { fold, lower, upper } from '@/domain/text';
import { getLang } from '@/i18n';
import { canonical } from './words';
import { fixDigits, leadingWeekdays, num, tame } from './common';

export interface ParsedExercise {
  /** Listede yazan ad */
  raw: string;
  /** Kütüphanedeki karşılığı; null ise kullanıcı seçer ya da kendi hareketi olarak eklenir */
  exerciseId: string | null;
  options: string[];
  sure: boolean;
  kind: 'strength' | 'cardio';
  phase: Phase;
  sets: number;
  repMin: number | null;
  repMax: number | null;
  weight: number | null;
  rir: number | null;
  rest: number | null;
  minutes: number | null;
  pace: string | null;
  notes: string | null;
  /** Set/tekrar listede yoktu, varsayılan yazıldı */
  guessed: boolean;
}
export interface ParsedDay { name: string; weekdays: number[]; items: ParsedExercise[] }
export interface ParsedWorkout { days: ParsedDay[]; ignored: string[] }

const CARDIO_WORDS = /\b(kardiyo|cardio|kosu|yuruyus|yurume|yuru|treadmill|walk|walking|run|running|jog|jogging|bisiklet|bike|cycling|eliptik|elliptical|kurek|rowing machine|rower|ip atlama|jump rope|skipping|stairmaster|merdiven|hiit|liss|spinning|kos|sprint|stepper|laufband|laufen|gehen|joggen|radfahren|fahrrad|ergometer|crosstrainer|rudergerat|seilspringen|spaziergang|tapis|course|marche|velo|rameur|corde a sauter|elliptique|cinta|correr|caminar|caminata|bici|bicicleta|eliptica|comba|corsa|camminata|cyclette|vogatore|ellittica|esteira|corrida|caminhada|eliptico|pular corda)\b/;
const MUSCLE = new Set('gogus chest sirt back bacak bacaklar leg legs omuz omuzlar shoulder shoulders kol kollar arm arms on arka ust alt karin core abs abdominal triceps tricep biceps bicep trapez traps kalca glute glutes hamstring hamstrings quad quads baldir calf calves push pull itis cekis upper lower vucut body full tum fullbody gun gunu day kanat bel lat lats kardiyo cardio pazu split antrenman antrenmani workout ve and on arka orta deltoid delts kuvvet hipertrofi heavy light agir hafif strength volume program programi a b c d'.split(' '));
/** Beş ek dilin kas ve bölünme adları; yalnızca başlık satırında aranır */
const MUSCLE_INTL = new Set('brust rucken bauch beine bein schulter schultern arme bizeps trizeps po gesass waden ganzkorper oberkorper unterkorper und rumpf nacken tag drucken ziehen poitrine pectoraux pecs dos jambes jambe cuisses epaules epaule bras abdos mollets fessiers et haut bas du corps ischios quadriceps trapezes pousser tirer pecho espalda pierna piernas hombro hombros brazo brazos gemelos gluteos gluteo y abdomen abdominales tren superior inferior cuerpo completo empuje tiron femoral cuadriceps petto dorso schiena gambe spalle braccia bicipiti tricipiti polpacci glutei addome addominali e parte alta bassa spinta trazione peito costas perna pernas ombro ombros braco bracos panturrilha panturrilhas posterior posteriores quadriceps inferiores superiores corpo inteiro empurrar puxar treino trapecio trapezio trapezi'.split(' '));
const isMuscleWord = (x: string) => MUSCLE.has(x) || (!/^(tr|en)$/.test(getLang()) && MUSCLE_INTL.has(x));
const REST_DAY = /\b(dinlenme|rest|off|izin|istirahat|tatil|bos gun|ruhetag|ruhe|pausentag|frei|repos|descanso|libre|riposo|reposo|folga)\b/;
const NUMS = '(\\d{1,3})(?:\\s*-\\s*(\\d{1,3}))?';

const HEAD: [keyof Cols, RegExp][] = [
  ['name', /^(hareket(ler)?( adi)?|egzersiz(ler)?( adi)?|exercises?|movement|isim|ad|ubung(en)?|exercices?|ejercicios?|esercizi(o)?|exercicios?|mouvement|movimiento)$/], ['sets', /^(set|sets|set sayisi|no of sets|satze|satz|series?|serien)$/], ['reps', /^(tekrar|tekrar sayisi|rep|reps|repetitions|tekrarlar|wdhl?|wh|wiederholungen|repeticiones|ripetizioni|rip|repeticoes)$/], ['setrep', /^(set x tekrar|set tekrar|sets x reps|sets reps|satze x wdh|satze wdh|series x reps?|series reps?|serie x rip|serie rip|series x repeticiones|series x repeticoes)$/],
  ['rest', /^(dinlenme|dinlenme suresi|rest|rest time|ara|mola|dinlenme sn|rest sec|rest s|pausen?|satzpause|pause (?:s|sek|sec)|repos|recup(?:eration)?|descanso|pausa|recupero|riposo|rec|intervalo)$/], ['weight', /^(kg|agirlik|agirlik kg|weight|weight kg|kilo|load|gewicht|gewicht kg|poids|poids kg|charge|peso|peso kg|carico|carga|carga kg)$/], ['rir', /^(rir|rpe)$/], ['notes', /^(not|notlar|note|notes|aciklama|tempo|notizen|notiz|bemerkung(en)?|hinweise?|remarques?|notas?|observac(iones|oes)|commenti)$/], ['minutes', /^(sure|sure dk|duration|time|dk|min|dauer|zeit|duree|temps|duracion|tiempo|durata|duracao)$/],
];
type Cols = Record<'name' | 'sets' | 'reps' | 'setrep' | 'rest' | 'weight' | 'rir' | 'notes' | 'minutes', number>;

/** "Hareket  Set  Tekrar  Dinlenme" satırı → sütun sırası */
function tableHeader(line: string): (keyof Cols)[] | null {
  const cells = /\t|\||\s{2,}/.test(line.trim()) ? line.trim().split(/\t|\||\s{2,}/) : line.trim().split(/\s+(?!sayısı|süresi|\()/i);
  const cols = cells.map((c) => HEAD.find(([, re]) => re.test(fold(c)))?.[0]).filter((c) => c != null);
  return cols.length >= 2 && cols.length >= cells.filter((c) => fold(c)).length - 1 && cols.some((c) => c === 'sets' || c === 'reps' || c === 'setrep') ? cols : null;
}

interface Found { sets: number | null; repMin: number | null; repMax: number | null; weight: number | null; rir: number | null; rest: number | null; minutes: number | null; pace: string | null; notes: string[]; text: string }

/** Nota yazılan birimler seçili dilde */
const SEC = () => (getLang() === 'tr' ? 'sn' : 's');
const MIN = () => (getLang() === 'tr' ? 'dk' : 'min');
const seconds = (n: string, unit: string) => Math.round(num(n) * (/^(dk|dakika|min|mins|minutes?|')/.test(unit) ? 60 : 1));

/** Satırdaki tüm sayısal bilgiyi alır; geriye kalan metin hareket adıdır. */
function extract(line: string): Found {
  const f: Found = { sets: null, repMin: null, repMax: null, weight: null, rir: null, rest: null, minutes: null, pace: null, notes: [], text: '' };
  let s = ` ${canonical(line)} `;
  const take = (re: RegExp, use: (m: RegExpMatchArray) => boolean | void) => {
    const m = s.match(re);
    if (m && use(m) !== false) s = s.slice(0, m.index) + ' \u0001 ' + s.slice(m.index! + m[0].length);
  };
  const reps = (a: string, b?: string) => {
    const [x, y] = [Number(a), Number(b ?? a)];
    f.repMin = Math.min(x, y);
    f.repMax = Math.max(x, y);
  };
  // RIR / RPE
  take(/\brir\s*[:=]?\s*(\d)(?:-(\d))?/i, (m) => { f.rir = Number(m[1]); });
  take(/\b(\d)(?:\s*-\s*(\d))?\s*rir\b/i, (m) => { if (f.rir != null) return false; f.rir = Number(m[1]); });
  take(/@?\s*\brpe\s*[:=]?\s*(\d+(?:[.,]5)?)(?:\s*-\s*(\d+))?/i, (m) => { f.rir ??= Math.max(0, Math.round(10 - num(m[2] ?? m[1]))); });
  // Dinlenme
  take(/(?:set aras[ıi]\s*)?(?:dinlenme(?:\s*s[üu]resi)?|dinlen|rest|ara|mola)\s*[:=]?\s*(\d+)[:.](\d{2})(?!\d)(?:\s*(?:dk|min))?/i, (m) => { f.rest = Number(m[1]) * 60 + Number(m[2]); });
  take(/(?:set aras[ıi]\s*)?(?:dinlenme(?:\s*s[üu]resi)?|dinlen|rest|ara|mola)\s*[:=]?\s*(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*(sn|saniye|dk|dakika|seconds|secs?|s|minutes|mins?|'|")?(?![\p{L}\d])/iu, (m) => { f.rest = seconds(m[2] ?? m[1], (m[3] ?? (num(m[1]) <= 5 ? 'dk' : 'sn')).toLowerCase()); });
  take(/(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*(sn|saniye|dk|dakika|seconds|secs?|s|minutes|mins?|'|")\s*(?:set aras[ıi]\s*)?(?:dinlenme|dinlen|rest|ara|mola)(?![\p{L}])/iu, (m) => { if (f.rest != null) return false; f.rest = seconds(m[2] ?? m[1], m[3].toLowerCase()); });
  // Hız ve eğim → tempo
  take(/(\d+(?:[.,]\d+)?(?:\s*-\s*\d+(?:[.,]\d+)?)?)\s*(km\s*\/?\s*(?:h|s|sa|saat)|kmh|mph)(?![\p{L}])/iu, (m) => { f.pace = m[0].trim(); });
  take(/(?:%\s*\d+(?:-\d+)?\s*(?:e[ğg]im(?:le|li)?|incline)?|(?:e[ğg]im|incline)\s*[:=]?\s*%?\s*\d+(?:-\d+)?\s*%?|\d+\s*%?\s*(?:e[ğg]im(?:le|li)?|incline))(?![\p{L}\d])/iu, (m) => { f.pace = [f.pace, m[0].trim()].filter(Boolean).join(', '); });
  take(/(?:nab[ıi]z|heart rate|hr)\s*[:=]?\s*\d+(?:\s*-\s*\d+)?/i, (m) => { f.pace = [f.pace, m[0].trim()].filter(Boolean).join(', '); });
  take(/\btempo\s*[:=]?\s*(\d(?:[-/ ]?\d){2,3})/i, (m) => { f.notes.push(`Tempo ${m[1]}`); });
  // Ağırlık
  take(/@?\s*(\d+(?:[.,]\d+)?)\s*(kg|kilo|lbs?|pound)(?![\p{L}])/iu, (m) => { f.weight = /^(lb|po)/i.test(m[2]) ? Math.round(num(m[1]) * 0.4536 * 2) / 2 : num(m[1]); });
  // Süreli set: 3 x 30 sn
  take(/(?<!\d)(\d{1,2})\s*(?:sets?)?\s*(?:x|\*|of)?\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*(sn|saniye|seconds|secs?|s|")(?![\p{L}])/iu, (m) => {
    if (!/x|\*|set/i.test(m[0])) return false;
    f.sets = Number(m[1]);
    f.notes.push(`${m[2]}${m[3] ? `-${m[3]}` : ''} ${SEC()}`);
  });
  // 4x12-10-8-6 / 3x12,10,8 : azalan tekrar
  take(/(?<!\d)(\d{1,2})\s*(?:sets?)?\s*[x*]\s*\(?(\d{1,2}(?:\s*[-/,]\s*\d{1,2}){2,})\)?/i, (m) => {
    if (f.sets != null) return false;
    const list = m[2].split(/[-/,]/).map(Number);
    f.sets = Number(m[1]);
    reps(String(Math.min(...list)), String(Math.max(...list)));
    f.notes.push(list.join('-'));
  });
  // 4x8-12 · 4 set x 10 · 4 sets of 8-12 · 3 set 12 tekrar
  take(new RegExp(`(?<![\\d.,])(\\d{1,2})(?:\\s*-\\s*(\\d{1,2}))?\\s*(?:sets?\\s*(?:x|\\*|of|,|/|-)?|[x*])\\s*\\(?${NUMS}\\)?\\s*(?:'?(?:er|ar|şer|şar))?\\s*(?:tekrar|reps?|repetitions?|tk)?(?![\\d\\p{L}]|\\s*(?:dk|dakika|min|sn|kg)(?!\\p{L}))`, 'iu'), (m) => {
    if (f.sets != null) return false;
    const first = Number(m[2] ?? m[1]);
    // "12x3": ilk sayı tekrar olabilir; set 7'den büyük ve diğeri küçükse ters yazılmıştır
    if (!/set/i.test(m[0]) && first > 7 && Number(m[4] ?? m[3]) <= 6) { f.sets = Number(m[4] ?? m[3]); reps(m[1], m[2]); }
    else { f.sets = first; reps(m[3], m[4]); }
  });
  take(new RegExp(`${NUMS}\\s*(?:tekrar|reps?)\\s*[x*,/-]?\\s*(\\d{1,2})\\s*sets?`, 'i'), (m) => { if (f.sets != null) return false; f.sets = Number(m[3]); reps(m[1], m[2]); });
  // 3xMax / 3 set tükeniş
  take(/(?<!\d)(\d{1,2})\s*(?:sets?\s*[x*]?|[x*])\s*(max|maks|maksimum|amrap|t[üu]keni[şs](?:e kadar)?|failure|son(?:una kadar)?)(?![\p{L}])/iu, (m) => { if (f.sets != null) return false; f.sets = Number(m[1]); f.notes.push('AMRAP'); });
  // 12-10-8-6 (set sayısı yazmadan)
  take(/(?<![\d.,])(\d{1,2}(?:\s*[-/]\s*\d{1,2}){2,5})(?![\d.,])\s*(?:tekrar|reps?)?/i, (m) => {
    if (f.sets != null && f.repMin != null) return false;
    const list = m[1].split(/[-/]/).map(Number);
    f.sets ??= list.length;
    reps(String(Math.min(...list)), String(Math.max(...list)));
    f.notes.push(list.join('-'));
  });
  take(/(?<!\d)(\d{1,2})\s*sets?(?![\p{L}])/iu, (m) => { if (f.sets != null) return false; f.sets = Number(m[1]); });
  take(/\bsets?\s*[:=]\s*(\d{1,2})/i, (m) => { if (f.sets != null) return false; f.sets = Number(m[1]); });
  take(new RegExp(`(?<!\\d)${NUMS}\\s*(?:tekrar|reps?)(?![\\p{L}])`, 'iu'), (m) => { if (f.repMin != null) return false; reps(m[1], m[2]); });
  take(new RegExp(`\\b(?:tekrar|reps?)\\s*[:=]\\s*${NUMS}`, 'i'), (m) => { if (f.repMin != null) return false; reps(m[1], m[2]); });
  // Süre: "20 dk", "30-40 min"; set-tekrar varsa bu dinlenmedir
  take(/(?<![\d.,])(\d{1,3}(?:[.,]5)?)(?:\s*-\s*(\d{1,3}))?\s*(dk|dakika|minutes|mins?|'|sn|saniye|seconds|secs?|s)(?![\p{L}])/iu, (m) => {
    const unit = m[3].toLowerCase();
    if (f.repMin != null || (f.sets != null && f.notes.length)) f.rest ??= seconds(m[2] ?? m[1], unit);
    else if (/^s/.test(unit)) f.notes.push(m[0].trim());
    else f.minutes = num(m[2] ?? m[1]);
  });
  take(/\(([^()]*)\)/, (m) => {
    const inner = m[1].replace(/\u0001/g, '').trim();
    // "(dambıl)" adın parçası, uzun açıklama nottur
    if (inner && tokens(inner).length <= 2 && inner.length < 22) return false;
    if (/\p{L}{2}/u.test(inner)) f.notes.push(inner);
  });
  // Sayılardan sonra kalan serbest metin nottur, önceki kısım addır
  const parts = s.replace(/[()[\]]/g, ' ').split('\u0001').map((p) => p.replace(/^[\s:;,/\-*=|@.x]+|[\s:;,/\-*=|@]+$/gi, (x) => (/x/i.test(x) && !/^[\sx*]+$/i.test(x) ? x.replace(/[^x]/gi, '') : '')).trim()).filter((p) => /\p{L}{2}/u.test(p));
  f.text = parts[0] ?? '';
  f.notes.push(...parts.slice(1).map((p) => p.replace(/\t/g, ' ')).filter((p) => !/^(set|sets|tekrar|reps?|x|kg|sn|dk|dinlenme|rest|arası|her|between|min)$/i.test(p)));
  return f;
}

/** Tablo satırını sütun sırasına göre "ad + etiketli değer" biçimine çevirir. */
function fromTable(line: string, cols: (keyof Cols)[]): string {
  let cells = line.split(/\t|\|/).map((c) => c.trim()).filter(Boolean);
  if (cells.length < 2) cells = line.trim().split(/\s{2,}/);
  const values = cols.filter((c) => c !== 'name');
  if (cells.length < 2) {
    // PDF metni sütunları tek boşlukla verir: sondaki sayısal parçaları geriye doğru ayır
    const m = line.trim().match(/^(.*?\p{L}[)\p{L}]*)\s+((?:\d+(?:[.,]\d+)?(?:\s*-\s*\d+)*\s*(?:sn|dk|kg|s|sec|min|"|')?\s*|max\s*|amrap\s*)+)(.*)$/iu);
    if (!m) return line;
    cells = [m[1], ...(m[2].match(/(?:\d+(?:[.,]\d+)?(?:\s*-\s*\d+)*\s*(?:sn|dk|kg|sec|min|s\b|"|')?|max|amrap)/gi) ?? []), m[3]].map((c) => c.trim()).filter(Boolean);
  }
  const nameAt = /\p{L}{3}/u.test(cells[0]) ? 0 : 1; // baştaki sıra numarası
  const name = cells[nameAt];
  const rest = cells.slice(nameAt + 1);
  const label: Partial<Record<keyof Cols, (v: string) => string>> = {
    sets: (v) => (/^\d+$/.test(v) ? `${v} set` : v), reps: (v) => (/^[\d\s-]+$/.test(v) ? (v.split('-').length > 2 ? v : `${v} tekrar`) : v), rest: (v) => `dinlenme ${v}`, weight: (v) => (/^[\d.,]+$/.test(v) ? `${v} kg` : v), rir: (v) => `RIR ${v}`, minutes: (v) => (/^\d+$/.test(v) ? `${v} dk` : v),
  };
  const out = rest.map((v, i) => (/^[-–—]$/.test(v) ? '' : (label[values[i]]?.(v) ?? v)));
  // set + tekrar yan yana: tek kalıp
  return [name, ...out].join('  ').replace(/(\d+) set\s+([\d\s-]+) tekrar/, '$1x$2').replace(/(\d+) set\s+(\d+(?:-\d+){2,})/, '$1x$2').replace(/(\d+) set\s+(max|amrap)/i, '$1x$2').replace(/(\d+) set\s+(\d+(?:-\d+)?\s*(?:sn|s|sec)\b)/i, '$1x$2');
}

/** "Göğüs - Arka Kol", "PUSH", "Üst Vücut A" */
const isMuscleTitle = (s: string) => {
  const w = fold(s).split(' ').filter(Boolean);
  return w.length > 0 && w.length <= 7 && w.every((x) => isMuscleWord(x) || /^\d$/.test(x)) && w.some((x) => isMuscleWord(x) && x.length > 1);
};
const DAY_NO = /^(?:(\d{1,2})\s*\.?\s*(?:g[üu]n|antrenman|idman|tag|einheit)|(?:g[üu]n|day|workout|antrenman|session|idman|program|full\s*body|t[üu]m v[üu]cut|upper|lower|push|pull|legs?|tag|einheit|te|training|trainingstag|ganzk[öo]rper|oberk[öo]rper|unterk[öo]rper|jour|s[ée]ance|entra[îi]nement|d[íi]a|sesi[óo]n|entreno|entrenamiento|rutina|giorno|sessione|allenamento|scheda|treino|sess[ãa]o|dia)\s*[-:#]?\s*(\d{1,2}|[A-E])|([A-E])\s*(?:g[üu]n[üu]|antrenman[ıi]?|day|program[ıi]?))(?![\p{L}\d])\s*/iu;

function dayHeader(line: string): { name: string; weekdays: number[]; strong: boolean; rest: boolean } | null {
  const clean = line.trim().replace(/^[#*•=\-–\s]+|[#*=\-–:\s]+$/g, '').replace(/\t+/g, ' ');
  if (!clean || clean.length > 70) return null;
  const w = leadingWeekdays(clean);
  if (w) {
    const no = w.rest.match(DAY_NO);
    if (/\d\s*[x*]\s*\d/.test(w.rest) && !no) return null;
    return { name: w.rest, weekdays: w.days, strong: true, rest: REST_DAY.test(fold(w.rest)) };
  }
  const m = clean.match(DAY_NO);
  if (m && !/\d\s*[x*]\s*\d/i.test(clean.slice(m[0].length)) && !/\b(set|tekrar|reps?)\b/i.test(canonical(clean))) {
    // "Gün 1 (Pazartesi) Göğüs"
    const inside = clean.slice(m[0].length).replace(/^[\s:()\-–]+/, '');
    const wd = leadingWeekdays(inside);
    return { name: (wd ? `${m[0].trim()} ${wd.rest}` : clean).replace(/[:\s]+$/, '').trim(), weekdays: wd?.days ?? [], strong: true, rest: REST_DAY.test(fold(clean)) };
  }
  if (isMuscleTitle(clean) && !/\d\s*(set|x)/i.test(clean)) return { name: clean, weekdays: [], strong: false, rest: false };
  return null;
}
const phaseHeader = (s: string): Phase | null => {
  const f = fold(s);
  return /^(isinma|warm ?up|warmup|aufwarmen|echauffement|calentamiento|riscaldamento|aquecimento)$/.test(f) ? 'warmup' : /^(soguma|cool ?down|bitis|finisher|esneme|stretching|abwarmen|dehnen|retour au calme|etirements|vuelta a la calma|enfriamiento|estiramientos|defaticamento|volta a calma|alongamento)$/.test(f) ? 'cooldown' : /^(ana bolum|ana antrenman|main|main workout|antrenman|agirlik|kuvvet|hauptteil|krafttraining|corps de seance|partie principale|parte principal|parte principale|parte centrale)$/.test(f) ? 'main' : null;
};
const title = (s: string) => (s === upper(s) && s.length > 3 ? lower(s).replace(/(^|[\s\-/(+&])(\p{L})/gu, (_, a, b) => a + upper(b)) : s);

export function parseWorkout(text: string, index: MatchIndex, dayLabel: (n: number) => string): ParsedWorkout {
  const lines = fixDigits(tame(text)).split('\n').map((l) => l.replace(/\s+$/, ''));
  const strongExists = lines.some((l) => dayHeader(l)?.strong);
  const days: ParsedDay[] = [];
  const ignored: string[] = [];
  let day: ParsedDay | null = null;
  let phase: Phase = 'main';
  let cols: (keyof Cols)[] | null = null;
  let defaults: Partial<Found> = {};
  let skipping = false;

  const open = (name: string, weekdays: number[] = []) => {
    day = { name: name ? title(name) : '', weekdays, items: [] };
    days.push(day);
    phase = 'main';
  };

  for (const line of lines) {
    const bare = line.trim().replace(/^[•·*▪►✓➤\-–]+\s*/, '').replace(/^\(?([A-Da-d]?\d{1,2})[.)]\s*(?=\p{L})/u, '').replace(/^\d{1,2}\s*[-–]\s+(?=\p{L})/u, '').replace(/^[A-Da-d](?:\d[\s.:)-]+|[.)]\s+)(?=\p{L})/u, '').replace(/^(?:cardio|kardiyo)\s*:\s*(?=\p{L})/iu, '');
    if (!/[\p{L}\d]/u.test(bare)) continue;
    const head = tableHeader(bare);
    if (head) { cols = head; continue; }
    const own = dayHeader(line);
    const ph = own ? null : phaseHeader(bare);
    if (ph) { phase = ph; continue; }

    const h = own ?? dayHeader(bare);
    if (h) {
      skipping = h.rest;
      if (h.rest) continue;
      if (h.strong || !strongExists) { open(h.name, h.weekdays); continue; }
      // Gün başlığı altında kas grubu alt başlığı: boş günün adı olur, yoksa atlanır
      const d = days.at(-1);
      if (d && !d.items.length && (!d.name || !isMuscleTitle(d.name))) d.name = d.name ? `${d.name} · ${title(h.name)}` : title(h.name);
      continue;
    }

    const source = cols ? fromTable(bare, cols) : bare;
    let f = extract(source);
    // Başlıksız tablo: "Bench Press 4 10 90"
    if (f.sets == null && f.minutes == null) {
      const m = source.match(/^(.*?\p{L}{2}[)\p{L}]*)[\s|:]+(\d{1,2})[\s|]+(\d{1,3}(?:-\d{1,3})?)(?:[\s|]+(\d{1,3}))?\s*$/u);
      if (m && Number(m[2]) <= 10) f = { ...extract(`${m[1]} ${m[2]}x${m[3]}`), rest: m[4] && Number(m[4]) >= 20 ? Number(m[4]) : f.rest };
    }
    const has = f.sets != null || f.repMin != null || f.minutes != null;
    const folded = fold(f.text);
    // Tüm liste için geçerli satır: "Tüm hareketler 3 set 12 tekrar, dinlenme 60 sn"
    if (/^(set aras|dinlenme|rest|setler arasi|tum hareket|her hareket|all exercises|every exercise|between sets|hareketler arasi)/.test(folded) || (!f.text && f.rest != null && !has)) {
      defaults = { ...defaults, ...Object.fromEntries(Object.entries({ sets: f.sets, repMin: f.repMin, repMax: f.repMax, rest: f.rest, rir: f.rir }).filter(([, v]) => v != null)) };
      continue;
    }
    if (skipping && !has) continue;
    if (!f.text) {
      // Set bilgisi alt satırda: önceki harekete ekle
      const prev = days.at(-1)?.items.at(-1);
      if (has && prev?.guessed) { apply(prev, f); continue; }
      if (has || /\p{L}/u.test(bare)) ignored.push(line.trim());
      continue;
    }
    let found = matchExercise(index, f.text);
    if ((found[0]?.score ?? 0) < SURE) {
      // Ad sayılardan sonra gelmiş olabilir: "sonra 20 dakika yürüyüş"
      for (const n of f.notes) {
        const other = matchExercise(index, n);
        if ((other[0]?.score ?? 0) >= 0.8) { found = other; f = { ...f, text: n, notes: f.notes.filter((x) => x !== n) }; break; }
      }
    }
    const best = found[0];
    const cardio = f.repMin == null && !!f.minutes && (CARDIO_WORDS.test(fold(f.text)) || (!!best && isCardio(best.id)));
    if (!has && (!best || best.score < 0.8 || tokens(f.text).length > 6)) { ignored.push(line.trim()); continue; }
    if (!day) open('');
    const sure = !!best && best.score >= SURE;
    const item: ParsedExercise = {
      raw: title(f.text.replace(/\s+/g, ' ')), exerciseId: sure ? best.id : cardio ? 'Walking_Treadmill' : null, options: found.map((x) => x.id), sure,
      kind: cardio || (sure && isCardio(best.id)) ? 'cardio' : 'strength', phase, sets: 3, repMin: 8, repMax: 12, weight: null, rir: null, rest: null, minutes: null, pace: null, notes: null, guessed: true,
    };
    if (item.kind === 'cardio') {
      if (!sure) item.sure = false;
      if (phase === 'main' && days.at(-1)!.items.length === 0 && /\b(isinma|warm|aufwarmen|echauffement|calentamiento|riscaldamento|aquecimento)\b/.test(fold(line))) item.phase = 'warmup';
    }
    apply(item, { ...f, sets: f.sets ?? defaults.sets ?? null, repMin: f.repMin ?? defaults.repMin ?? null, repMax: f.repMax ?? defaults.repMax ?? null, rest: f.rest ?? defaults.rest ?? null, rir: f.rir ?? defaults.rir ?? null });
    days.at(-1)!.items.push(item);
  }

  const kept = days.filter((d) => d.items.length);
  kept.forEach((d, i) => (d.name ||= d.weekdays.length ? d.weekdays.map(weekdayName).join(' / ') : dayLabel(i + 1)));
  return { days: kept, ignored };

  function apply(item: ParsedExercise, f: Found) {
    if (f.sets != null || f.repMin != null || f.minutes != null) item.guessed = false;
    if (item.kind === 'cardio') {
      item.sets = Math.max(1, f.sets ?? 1);
      item.repMin = item.repMax = null;
      item.minutes = f.minutes ?? 20;
      item.pace = f.pace;
    } else {
      item.sets = Math.min(20, Math.max(1, f.sets ?? item.sets));
      if (f.repMin != null) [item.repMin, item.repMax] = [f.repMin, f.repMax];
      else if (f.notes.some((n) => /\d (?:sn|s)$|AMRAP/.test(n))) item.repMin = item.repMax = null;
      if (f.pace) f.notes.push(f.pace);
      if (f.minutes) f.notes.push(`${f.minutes} ${MIN()}`);
    }
    item.weight = f.weight;
    item.rir = f.rir;
    item.rest = f.rest;
    item.notes = f.notes.join(' · ') || null;
  }
}

const CARDIO_IDS = new Set(['Walking_Treadmill', 'Running_Treadmill', 'Elliptical_Trainer', 'Bicycling_Stationary', 'Recumbent_Bike', 'Rowing_Stationary', 'Stairmaster', 'Rope_Jumping', 'Jogging_Treadmill', 'Running_Outdoor', 'Walking_Outdoor', 'Bicycling', 'Step_Mill', 'Trail_Running_Walking']);
export const isCardio = (id: string) => CARDIO_IDS.has(id);
