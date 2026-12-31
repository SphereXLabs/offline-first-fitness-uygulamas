import { EXERCISE_ALIASES } from './exerciseAliases';
import { extraLang } from '@/i18n';
import { EXERCISE_NAMES_TR } from './exerciseNames';
import { EXERCISE_ALIASES_INTL } from './exerciseNamesIntl';
import { EXTRA_WORDS } from './exerciseWords';
import { umlauts } from './umlauts';
import { fold } from './text';

/** Yazım farklarını tek biçime indirir. fold() sonrası uygulanır. */
const PHRASES: [RegExp, string][] = [
  [/\b(?:pull ?ups?|pullups?)\b/g, 'pullup'], [/\b(?:push ?ups?|pushups?)\b/g, 'pushup'], [/\b(?:chin ?ups?)\b/g, 'chinup'], [/\bsit ?ups?\b/g, 'situp'], [/\bstep ?ups?\b/g, 'stepup'],
  [/\bpull ?downs?\b/g, 'pulldown'], [/\bpush ?downs?\b/g, 'pushdown'], [/\bpress ?downs?\b/g, 'pressdown'], [/\bdead ?lifts?\b/g, 'deadlift'], [/\bbody ?weight\b/g, 'bodyweight'], [/\bt ?bar\b/g, 'tbar'], [/\b(?:e )?z ?bar\b/g, 'ezbar'], [/\bez ?bar\b/g, 'ezbar'],
  [/\b(?:one|single|tek) ?(?:arm|kol)\b/g, 'onearm'], [/\b(?:one|single|tek) ?(?:leg|legged|bacak)\b/g, 'oneleg'], [/\bbench pres+\b/g, 'bench press'], [/\bcross ?over\b/g, 'crossover'],
  [/\bskull ?crushers?\b/g, 'skullcrusher'], [/\bkick ?backs?\b/g, 'kickback'], [/\bhip ?thrusts?\b/g, 'hip thrust'], [/\bface ?pulls?\b/g, 'facepull'], [/\bpull ?over\b/g, 'pullover'], [/\bab ?wheel\b/g, 'abwheel'],
  [/\barka kol\b/g, 'triceps'], [/\bon kol\b/g, 'biceps'], [/\blat pull(?! )\b$/g, 'lat pulldown'], [/\bvucut agirligi(?:yla)?\b/g, 'bodyweight'],
];
const WORDS: Record<string, string> = {
  dambil: 'dumbbell', dambillar: 'dumbbell', dambilla: 'dumbbell', dumbell: 'dumbbell', dumbel: 'dumbbell', dumbbel: 'dumbbell', dumble: 'dumbbell', db: 'dumbbell', dumbells: 'dumbbell', dumbil: 'dumbbell', dumbil̇: 'dumbbell', damil: 'dumbbell',
  halter: 'barbell', barbel: 'barbell', bb: 'barbell', barble: 'barbell', barla: 'barbell', kablo: 'cable', kabloda: 'cable', kabloyla: 'cable', makina: 'machine', makine: 'machine', makinede: 'machine', makinada: 'machine', makinesi: 'machine', makinasi: 'machine', aleti: 'machine', aletinde: 'machine', alet: 'machine',
  egimli: 'incline', egik: 'incline', inclined: 'incline', inclane: 'incline', oturarak: 'seated', seating: 'seated', oturur: 'seated', ayakta: 'standing', yatarak: 'lying', genis: 'wide', dar: 'close', narrow: 'close', tutus: 'grip', tutusla: 'grip', ters: 'reverse',
  pres: 'press', presi: 'press', presses: 'press', skuat: 'squat', squad: 'squat', scuat: 'squat', skwat: 'squat', korl: 'curl', curll: 'curl', tricep: 'triceps', triseps: 'triceps', trisep: 'triceps', bicep: 'biceps', bisep: 'biceps', biseps: 'biceps', pazu: 'biceps', pazi: 'biceps',
  omuz: 'shoulder', omuzlar: 'shoulder', gogus: 'chest', sinav: 'pushup', barfiks: 'pullup', barfix: 'pullup', mekik: 'crunch', acis: 'fly', acma: 'fly', flye: 'fly', flys: 'fly', flies: 'fly', flyes: 'fly', baldir: 'calf', kalf: 'calf', calves: 'calf', kalca: 'glute', bacak: 'leg', bilek: 'wrist',
  hammers: 'hammer', cekic: 'hammer', yana: 'side', yan: 'side', laterals: 'lateral', raises: 'raise', rises: 'raise', rise: 'raise', kaldirma: 'raise', kaldiris: 'raise', extensions: 'extension', extention: 'extension', ekstansiyon: 'extension', ekstansiyonu: 'extension', ext: 'extension', overhed: 'overhead', legs: 'leg', cekis: 'row', cekme: 'row', rowing: 'row', halat: 'rope', halatla: 'rope', ip: 'rope', koprusu: 'kopru',
  decline: 'decline', romen: 'romanian', bulgar: 'bulgarian', smit: 'smith', kb: 'kettlebell',
};
const DROP = new Set(['ile', 'the', 'with', 'a', 'and', 've', 'on', 'hareketi', 'hareket', 'exercise', 'egzersizi', 'agirlik', 'weight', 'adet', 'li', 'lu', 'lik']);
const single = (w: string) => (w.length > 3 && w.endsWith('s') && !/ss$|triceps|biceps|abs$/.test(w) ? w.slice(0, -1) : w);

export function tokens(name: string): string[] {
  let s = fold(umlauts(name));
  const l = extraLang();
  if (l) {
    const x = EXTRA_WORDS[l];
    for (const [re, to] of x.phrases) s = s.replace(re, to);
    s = s.split(' ').filter((w) => !x.drop.includes(w)).map((w) => (Object.hasOwn(x.map, w) ? x.map[w] : w)).join(' ');
  }
  for (const [re, to] of PHRASES) s = s.replace(re, to);
  return [...new Set(s.split(' ').map((w) => single(WORDS[w] ?? w)).filter((w) => w && !DROP.has(w)))];
}

export interface Match { id: string; score: number }
interface Entry { id: string; toks: string[]; curated: boolean }
export interface MatchIndex { exact: Map<string, string>; entries: Entry[]; byToken: Map<string, number[]>; idf: (w: string) => number }

const keyOf = (toks: string[]) => [...toks].sort().join(' ');

/** Tüm kütüphane (kullanıcının özel hareketleri dahil) için arama dizini. ~900 kayıtta birkaç ms. */
export function buildMatchIndex(list: { id: string; name: string }[]): MatchIndex {
  const entries: Entry[] = [];
  const exact = new Map<string, string>();
  const known = new Set(list.map((e) => e.id));
  const add = (id: string, name: string, curated: boolean) => {
    const toks = tokens(name);
    if (!toks.length) return;
    entries.push({ id, toks, curated });
    if (!exact.has(keyOf(toks))) exact.set(keyOf(toks), id);
  };
  for (const e of list) if (e.id.startsWith('custom:')) add(e.id, e.name, true);
  // Seçili dilin adları önce gelir; Türkçe ve İngilizce her dilde okunur
  const l = extraLang();
  if (l) for (const [id, names] of Object.entries(EXERCISE_ALIASES_INTL[l])) if (known.has(id)) for (const n of names) add(id, n, true);
  for (const [id, names] of Object.entries(EXERCISE_ALIASES)) if (known.has(id)) for (const n of names.split('|')) add(id, n, true);
  for (const [id, name] of Object.entries(EXERCISE_NAMES_TR)) if (known.has(id)) add(id, name, true);
  for (const e of list) if (!e.id.startsWith('custom:')) add(e.id, e.name, false);
  const byToken = new Map<string, number[]>();
  entries.forEach((e, i) => e.toks.forEach((w) => (byToken.get(w) ?? byToken.set(w, []).get(w)!).push(i)));
  return { exact, entries, byToken, idf: (w) => Math.log(1 + entries.length / ((byToken.get(w)?.length ?? 0) + 1)) };
}

/** En çok bir harf farkı (ekleme, silme, değişme, komşu yer değiştirme). */
export function nearly(a: string, b: string) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** En iyi eşleşmeler, puana göre (1 = birebir). 0.62 altı güvenilmez kabul edilir. */
export function matchExercise(index: MatchIndex, name: string, limit = 5): Match[] {
  let toks = tokens(name);
  if (!toks.length) return [];
  // OCR ve yazım hatası: bilinmeyen kelimeyi bir harf uzaktaki bilinenle değiştir
  toks = toks.map((w) => (index.byToken.has(w) || w.length < 4 ? w : ([...index.byToken.keys()].find((k) => nearly(w, k)) ?? w)));
  const hit = index.exact.get(keyOf(toks));
  const total = toks.reduce((n, w) => n + index.idf(w), 0);
  const best = new Map<string, number>();
  if (hit) best.set(hit, 1);
  const seen = new Set<number>();
  for (const w of toks) for (const i of index.byToken.get(w) ?? []) seen.add(i);
  for (const i of seen) {
    const e = index.entries[i];
    let common = 0;
    let own = 0;
    for (const w of e.toks) {
      const v = index.idf(w);
      own += v;
      if (toks.includes(w)) common += v;
    }
    const score = Math.min(0.97, (common / (total + own - common)) * (e.curated ? 1.08 : 1));
    if (score > (best.get(e.id) ?? 0)) best.set(e.id, score);
  }
  return [...best].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score).slice(0, limit);
}
export const SURE = 0.62;
