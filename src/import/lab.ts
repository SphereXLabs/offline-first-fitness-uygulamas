import { tame } from './common';
import { MARKERS } from '@/domain/markers';
import { markerAliases } from '@/domain/markerNames';
import { parseDay } from '@/domain/dates';
import { lazy } from '@/domain/lazy';
import { fold } from '@/domain/text';

export interface ParsedLabRow { name: string; value: number; unit: string; ref: string | null; line: string;
  /** Birim raporda okunamadı; tetkikin yaygın birimi yazıldı */
  unitGuessed: boolean }
export interface ParsedLab { date: string | null; lab: string | null; rows: ParsedLabRow[]; ignored: string[] }

const UNIT = /(?:tsd|mio|giga|tera|g|t)\.?\s*\/\s*(?:[µμu]l|nl|pl)|(?<!\p{L})\/\s*[np]l(?!\p{L})|(?:x\s*)?10\s*[\^*]?\s*[³⁶3-9]\s*\/\s*(?:[uµμ]?l|mm3|mm³)|(?:[µμu]?g|ng|pg|mg|g|mmol|nmol|pmol|[µμu]mol|m?i?u|[µμu]?i?u|k|cells|mm)\s*\/\s*(?:dk\/1[.,]73\s*m\S*|min\/1[.,]73\s*m\S*|d[lL]|m[lL]|[lL]|[µμu][lL]|sa(?:at)?|h|mm3)|ml\/(?:dk|min)(?:\/1[.,]73\s*m\S*)?|mm\/(?:sa(?:at)?|h)|(?<![\p{L}\d])(?:fl|pg|sn|sec)(?![\p{L}])|%/iu;
/** Fotoğraf okumanın birimlerde sık yaptığı harf hataları: "mlU/L" → mIU/L, "mgldL" → mg/dL, "UIL" → U/L, "plU/mL" → µIU/mL */
const fixUnits = (l: string) => l
  // Fransızca, İspanyolca, İtalyanca ve Portekizce raporlarda IU yerine UI yazılır
  .replace(/(?<![\p{L}\d])([mµμu]?)UI(?=\s*\/\s*m?[lL](?![\p{L}]))/gu, (_, p: string) => `${p === 'u' ? 'µ' : p}IU`)
  .replace(/(?<![\p{L}\d])([mµμup]?)[Il1|]U(?=\s*[/Il1|]\s*[mdµμu]?[Ll](?![\p{L}]))/gu, (_, p: string) => `${p === 'p' || p === 'u' ? 'µ' : p}IU`)
  .replace(/(?<![\p{L}\d])([µμu]?g|mg|ng|pg|[mnpµμu]mol|[mµμ]?I?U)\s*[Il1|]\s*([mdµμu]?)[Ll](?![\p{L}])/gu, '$1/$2L');
const VALUE = /(?<![\p{L}\d.,])([<>≤≥]?\s*\d+(?:[.,]\d+)?)(?![\d]|[.,]\d)/gu;
const RANGE = /(?:[(\[]?\s*(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)\s*[)\]]?)|(?:[(\[]?\s*[<>≤≥]\s*=?\s*\d+(?:[.,]\d+)?\s*[)\]]?)/;
const n = (s: string) => Number(s.replace(/[<>≤≥\s]/g, '').replace(',', '.'));

const lookup = lazy(() => MARKERS.flatMap((m) => [m.name, ...m.alias.split('|'), ...markerAliases(m.name)].map((a) => ({ m, words: fold(a).split(' ') }))).sort((a, b) => b.words.length - a.words.length || b.words.join('').length - a.words.join('').length));

/** Satır başında bilinen bir tetkik adı arar; en uzun ad kazanır ("LDL kolesterol" ≠ "Kolesterol"). */
function findMarker(line: string): { m: (typeof MARKERS)[number]; end: number } | null {
  const words = [...line.matchAll(/[\p{L}\d]+/gu)];
  const f = words.map((w) => fold(w[0]).replace(/ /g, ''));
  for (const { m, words: a } of lookup()) {
    for (let i = 0; i <= Math.min(2, f.length - a.length); i++) {
      if (!a.every((x, k) => f[i + k] === x)) continue;
      // Önünde yalnızca sıra no veya "S-", "Serum" gibi ek olabilir
      if (i && !words.slice(0, i).every((w) => /^(\d{1,3}|s|p|serum|plazma|plasma|total|kan|i|im|sérum|sang|blut|sangre|suero|siero|sangue|soro)$/i.test(w[0]))) continue;
      const end = words[i + a.length - 1].index + words[i + a.length - 1][0].length;
      // Kısa simgeler (K, Na, Mg, Fe) yalnızca hemen ardından sayı geliyorsa
      if (a.length === 1 && a[0].length <= 2 && !/^[\s:()\p{L}]{0,14}[:\s]\s*[<>]?\d/u.test(line.slice(end))) continue;
      return { m, end };
    }
  }
  return null;
}

const cleanUnit = (u: string) => u.replace(/\s+/g, '').replace(/μ/g, 'µ').replace(/^u(?=g\/|mol|IU)/, 'µ').replace(/dl$/i, 'dL').replace(/\/ml$/i, '/mL').replace(/\/l$/i, '/L').replace(/^(?:x)?10[\^*]?([3-9³⁶])\//i, (_, e) => `10${({ 3: '³', 6: '⁶' } as Record<string, string>)[e] ?? e}/`).replace(/\/ul$/i, '/µL').replace(/\/µl$/i, '/µL').replace(/^u\//, 'U/').replace(/^iu\//i, 'IU/').replace(/^miu\//i, 'mIU/').replace(/^µiu\//i, 'µIU/').replace(/^fl$/i, 'fL');

export function parseLab(text: string): ParsedLab {
  const lines = tame(text).replace(/[–—−]/g, '-').replace(/\u00a0/g, ' ').split('\n').map((l) => fixUnits(l.trim())).filter(Boolean);
  const out: ParsedLab = { date: null, lab: null, rows: [], ignored: [] };

  // Tarih: numune/örnek tarihi önce gelir, doğum tarihi hiç kullanılmaz
  const dates: { day: string; rank: number }[] = [];
  lines.forEach((l, i) => {
    for (const m of l.matchAll(/(?<!\d)(\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}-\d{2}-\d{2})(?!\d)/g)) {
      const day = m[1].length === 10 && m[1][4] === '-' ? m[1] : parseDay(m[1]);
      const before = fold(`${lines[i - 1]?.match(/\d/) ? '' : (lines[i - 1] ?? '')} ${l.slice(0, m.index)}`);
      if (!day || /(dogum|birth|d tarihi|geburtsdatum|geb|geboren|naissance|ne le|nee le|nacimiento|nascita|nato il|nata il|nascimento)[^\d]*$/.test(before)) continue;
      dates.push({ day, rank: /(numune|ornek|alma|alinma|collect|sample|kabul|istem|tetkik|entnahme|abnahme|probe|prelevement|preleve|extraccion|muestra|toma|prelievo|campione|coleta|amostra)/.test(before) ? 0 : /(sonuc|onay|rapor|report|result|tarih|date|befund|ergebnis|datum|edition|informe|resultado|fecha|referto|risultat|laudo|data)/.test(before) ? 1 : 2 });
    }
  });
  out.date = dates.sort((a, b) => a.rank - b.rank)[0]?.day ?? null;
  const labLine = lines.slice(0, 12).find((l) => /(laboratuvar|laboratory|hastane|hospital|tıp merkezi|labs?\b|poliklinik|\blabor\b|medizinisches labor|laboratoire|laboratorio|laboratório|klinikum|krankenhaus|h[ôo]pital|ospedale|cl[íi]nica|clinique|biologie médicale)/i.test(l) && !/\d{2}[.:/]\d{2}/.test(l));
  if (labLine) out.lab = labLine.replace(/\t.*/, '').replace(/^(laboratuvar(?: adı)?|laboratory|labor|laboratoire|laboratorio|laboratório)\s*:\s*/i, '').slice(0, 60);

  const seen = new Set<string>();
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const hit = findMarker(line);
    if (!hit) continue;
    let rest = line.slice(hit.end).replace(/\(([^)\d]*)\)/g, ' ');
    // Ad bir satırda, değer sonraki satırda (dar OCR sütunları)
    if (!/\d/.test(rest) && lines[i + 1] && /^[<>*HLNhl\s]*\d/.test(lines[i + 1])) { rest = ` ${lines[i + 1]}`; line = `${line} ${lines[i + 1]}`; }
    if (seen.has(hit.m.name)) continue;

    const range = rest.match(new RegExp(RANGE.source, 'g')) ?? [];
    // Sonuç "< 0.5" gibi yazılmış olabilir: ilk sayı aralığa ait değilse sonuçtur
    let masked = rest;
    let ref: string | null = null;
    for (const r of range.toReversed()) {
      const at = masked.lastIndexOf(r);
      const isSpan = /\d\s*-\s*\d/.test(r);
      if (!isSpan && !/\d/.test(masked.slice(0, at).replace(UNIT, ''))) continue;
      ref ??= r.replace(/[()[\]]/g, '').replace(/\s+/g, ' ').trim();
      masked = masked.slice(0, at) + ' '.repeat(r.length) + masked.slice(at + r.length);
    }
    const unitM = masked.match(UNIT);
    const noUnit = unitM ? masked.replace(UNIT, (u) => ' '.repeat(u.length)) : masked;
    const value = [...noUnit.matchAll(VALUE)][0];
    if (!value) { if (/\d/.test(rest)) out.ignored.push(line); continue; }
    // "AST 22 ALT 19": aynı satırdaki sonraki tetkik ayrı satır gibi işlenir
    const tail = rest.slice(value.index + value[0].length).trim();
    if (/\d/.test(tail) && !range.length && findMarker(tail)) lines.splice(i + 1, 0, tail);
    let v = n(value[1]);
    const unit = unitM ? cleanUnit(unitM[0]) : hit.m.unit;
    // "7.500 /µL" binlik ayırıcıdır
    if (/^(?:cells)?\/?µL$|\/mm3/i.test(unit) && /^\d{1,3}[.,]\d{3}$/.test(value[1].trim())) v *= 1000;
    seen.add(hit.m.name);
    if (!Number.isFinite(v)) { out.ignored.push(line); continue; }
    out.rows.push({ name: hit.m.name, value: v, unit, ref, line, unitGuessed: !unitM && !!unit });
  }
  return out;
}

/** Metnin ne olduğunu tahmin eder; emin değilse null. */
export function guessKind(text: string): 'workout' | 'nutrition' | 'lab' | null {
  text = tame(text);
  const f = fold(text);
  const count = (re: RegExp) => f.match(re)?.length ?? 0;
  const score = {
    lab: parseLab(text).rows.length * 2 + count(/\b(referans|laboratuvar|numune|tetkik|hemogram|biyokimya|referenzbereich|labor|blutbild|befund|laboratoire|hemogramme|laboratorio|hemograma|analitica|referto|emocromo|laudo)\b/g),
    nutrition: count(/\b(kahvalti|ogle|aksam|ara ogun|ogun|breakfast|lunch|dinner|snack|yumurta|dilim|kase|bardak|kasigi|diyet|kcal|fruhstuck|mittagessen|abendessen|petit dejeuner|dejeuner|diner|collation|desayuno|almuerzo|comida|cena|merienda|colazione|pranzo|spuntino|cafe da manha|almoco|jantar|lanche)\b/g) + count(/\b\d+ (gr|g|gram)\b/g),
    workout: (text.match(/\d\s*[x×*]\s*\d/gi)?.length ?? 0) * 2 + count(/\b(set|tekrar|reps|squat|bench|deadlift|curl|press|row|antrenman|workout|dinlenme|satze|wdh|wiederholungen|series|serie|repeticiones|ripetizioni|repeticoes|kniebeugen?|bankdrucken|training|entrenamiento|allenamento|treino|recupero|descanso|repos)\b/g),
  };
  const [first, second] = Object.entries(score).sort((a, b) => b[1] - a[1]);
  return first[1] >= 3 && first[1] > second[1] * 1.3 ? (first[0] as 'lab') : null;
}
