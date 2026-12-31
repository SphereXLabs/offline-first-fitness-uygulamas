import { linesToText } from '@/import/layout';
import type { OcrLine } from '@/services/reader';
import { readFileSync } from 'node:fs';
import { classifyFood, loadLabels, type LabelFile } from '@/domain/foodPhoto';
import { buildFoodIndex, parseFoods } from '@/domain/foods';
import { parseLab } from '@/import/lab';
import { parseNutrition } from '@/import/nutrition';
import { FOOD_LINES } from './corpus/foods';
import { LABS } from './corpus/lab';
import { NUTRITION } from './corpus/nutrition';
import { buildMatchIndex } from '@/domain/exerciseMatch';
import { parseWorkout, type ParsedExercise } from '@/import/workout';
import { WORKOUTS } from './corpus/workout';
import { bundle } from './helpers';

const show = (i: ParsedExercise) => [i.exerciseId && i.sure ? i.exerciseId : '?', i.kind === 'cardio' ? '' : `${i.sets}x${i.repMin == null ? 'max' : i.repMin === i.repMax ? i.repMin : `${i.repMin}-${i.repMax}`}`, i.minutes != null && `min=${i.minutes}`].filter(Boolean).join(' ');
export function scoreWorkouts(cases = WORKOUTS) {
  const index = buildMatchIndex(bundle());
  const r = { days: [0, 0], names: [0, 0], numbers: [0, 0], extras: [0, 0], errors: [] as string[] };
  const add = (k: 'days' | 'names' | 'numbers' | 'extras', ok: boolean, msg: string) => { r[k][1]++; if (ok) r[k][0]++; else r.errors.push(msg); };
  for (const c of cases) {
    const got = parseWorkout(c.text, index, (n) => `${n}. Gün`);
    c.expect.items.forEach((items, d) => {
      const day = got.days[d];
      add('days', !!day && day.items.length === items.length && (c.expect.weekdays ? String(day.weekdays) === String(c.expect.weekdays[d]) : true) && (items.length === 0 || c.name.startsWith('Ev') || day.name.toLocaleLowerCase('tr') === c.expect.days[d].toLocaleLowerCase('tr')), `${c.name} › gün ${d + 1}: beklenen "${c.expect.days[d]}" ${items.length} hareket, bulunan "${day?.name}" [${day?.weekdays}] ${day?.items.length}`);
      items.forEach((e, n) => {
        const [id, ...rest] = e.split(' ');
        const g = day?.items[n];
        add('names', !!g && (id === '?' ? !g.sure : id.split('|').includes(g.exerciseId ?? '')), `${c.name} › ${e} → ${g ? `${g.raw} = ${show(g)}` : 'yok'}`);
        const main = rest.find((x) => /x|min=/.test(x))!;
        add('numbers', !!g && (main.endsWith('x*') ? show(g).split(' ')[1].startsWith(main.slice(0, -1)) : show(g).split(' ')[1] === main), `${c.name} › ${e} → sayı ${g && show(g)}`);
        for (const x of rest.filter((y) => /^(r|w|rir)=/.test(y))) {
          const [k, v] = x.split('=');
          add('extras', !!g && Number(v) === { r: g.rest, w: g.weight, rir: g.rir }[k as 'r'], `${c.name} › ${e} → ${k}: ${g && JSON.stringify([g.rest, g.weight, g.rir])}`);
        }
      });
    });
    if (got.days.length !== c.expect.items.length) r.errors.push(`${c.name}: ${got.days.length} gün (${got.days.map((x) => x.name)})`);
  }
  return r;
}

type Count = [number, number];
const hit = (c: Count, errors: string[], ok: boolean, msg: string) => { c[1]++; if (ok) c[0]++; else errors.push(msg); };

export function scoreFoods(lines = FOOD_LINES) {
  const index = buildFoodIndex();
  const r = { names: [0, 0] as Count, grams: [0, 0] as Count, errors: [] as string[] };
  for (const [text, id, g] of lines) {
    const got = parseFoods(index, text);
    hit(r.names, r.errors, got.length === 1 && id.split('|').includes(got[0].id ?? ''), `${text} → ${got.map((x) => `${x.id} ${x.g}`)} (beklenen ${id})`);
    if (g != null) hit(r.grams, r.errors, got[0]?.g === g && !got[0].approx, `${text} → ${got[0]?.g} g`);
  }
  return r;
}
export function scoreNutrition(cases = NUTRITION) {
  const index = buildFoodIndex();
  const r = { meals: [0, 0] as Count, foods: [0, 0] as Count, targets: [0, 0] as Count, errors: [] as string[] };
  for (const c of cases) {
    const got = parseNutrition(c.text, index);
    for (const [k, v] of Object.entries(c.target ?? {})) hit(r.targets, r.errors, got.target[k as 'kcal'] === v, `${c.name} › ${k}: ${got.target[k as 'kcal']} (${v})`);
    if (got.meals.length !== c.meals.length) r.errors.push(`${c.name}: ${got.meals.map((m) => m.name)}`);
    c.meals.forEach(([name, time, foods], i) => {
      const m = got.meals[i];
      hit(r.meals, r.errors, m?.name === name && m.time === time && m.items.length === foods.length && (!c.weekdays || String(m.weekdays) === String(c.weekdays[i])), `${c.name} › ${name} ${time}: ${m?.name} ${m?.time} [${m?.weekdays}] ${m?.items.map((x) => `${x.raw}=${x.id}`)}`);
      foods.forEach((f, j) => {
        const [id, g] = f.split(':');
        const x = m?.items[j];
        hit(r.foods, r.errors, x?.id === id && (!g || x.g === Number(g)), `${c.name} › ${name} › ${f}: ${x?.raw} = ${x?.id} ${x?.g}`);
      });
    });
  }
  return r;
}
export function scoreLabs(cases = LABS) {
  const r = { dates: [0, 0] as Count, values: [0, 0] as Count, refs: [0, 0] as Count, extra: 0, errors: [] as string[] };
  for (const c of cases) {
    const got = parseLab(c.text);
    hit(r.dates, r.errors, got.date === c.date, `${c.name}: tarih ${got.date}`);
    for (const [name, [v, unit, ref]] of Object.entries(c.rows)) {
      const x = got.rows.find((y) => y.name === name);
      hit(r.values, r.errors, x?.value === v && x.unit === unit, `${c.name} › ${name}: ${x?.value} ${x?.unit} (${v} ${unit})`);
      if (ref) hit(r.refs, r.errors, x?.ref === ref, `${c.name} › ${name}: ref ${x?.ref} (${ref})`);
    }
    const extra = got.rows.filter((y) => !(y.name in c.rows));
    r.extra += extra.length;
    if (extra.length) r.errors.push(`${c.name}: fazladan ${extra.map((x) => `${x.name}=${x.value}`)}`);
  }
  return r;
}

/** Gerçek yemek fotoğraflarının (TurkishFoods-25 test bölümü, Food-101) model vektörleri; fotoğrafların kendisi repoda yok. */
export function scorePhotos() {
  const labels = loadLabels(JSON.parse(readFileSync('assets/data/food-labels.json', 'utf8')) as LabelFile);
  const f = JSON.parse(readFileSync('tests/corpus/photo-vectors.json', 'utf8')) as { dim: number; set: string[]; y: string[]; data: string };
  const bytes = new Int8Array(Buffer.from(f.data, 'base64'));
  const out: Record<string, { n: number; top1: number; top3: number; top5: number; clear: number; clearRight: number; rejected: number }> = {};
  f.y.forEach((y, i) => {
    const r = classifyFood(labels, [[...bytes.subarray(i * f.dim, (i + 1) * f.dim)]], 5);
    const o = (out[f.set[i]] ??= { n: 0, top1: 0, top3: 0, top5: 0, clear: 0, clearRight: 0, rejected: 0 });
    const at = r.guesses.findIndex((g) => g.id === y);
    o.n++;
    if (at === 0) o.top1++;
    if (at >= 0 && at < 3) o.top3++;
    if (at >= 0) o.top5++;
    if (!r.food) o.rejected++;
    if (r.food && r.clear) { o.clear++; if (at === 0) o.clearRight++; }
  });
  for (const o of Object.values(out)) { o.top1 /= o.n; o.top3 /= o.n; o.top5 /= o.n; }
  return out;
}

/**
 * Eğik çekilmiş tablo fotoğrafı benzetimi: hücre kutuları döndürülür, yamultulur ve titretilir;
 * kaç satırın bütün kaldığı sayılır. (OCR'ın harf hatasını değil, satır birleştirmeyi ölçer.)
 */
export function scoreTilt() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows: Count = [0, 0];
  const errors: string[] = [];
  const names = ['Bench Press', 'Eğimli Dambıl Press', 'Squat', 'Lat Pulldown', 'Barfiks', 'Romanian Deadlift', 'Lateral Raise', 'Plank'];
  for (let page = 0; page < 200; page++) {
    const deg = (rnd() - 0.5) * 12, persp = (rnd() - 0.5) * 0.08, aspect = 0.75, n = 6 + Math.floor(rnd() * 14);
    const pitch = 0.8 / n * (0.5 + rnd() * 0.5), h = Math.min(0.022, pitch * 0.5), t = Math.tan((deg * Math.PI) / 180);
    const xs = [0.05, 0.5, 0.62, 0.8], want: string[] = [], lines: OcrLine[] = [];
    for (let i = 0; i < n; i++) {
      const cells = [names[i % names.length], String(3 + (i % 3)), `${6 + (i % 7)}-${10 + (i % 5)}`, `${60 + 15 * (i % 4)} sn`];
      want.push(cells.join('\t'));
      cells.forEach((text, k) => {
        const w = text.length * h * 0.6 / aspect, cx = xs[k] + w / 2, y0 = 0.1 + i * pitch;
        // Oranlı eksenlerde eğim: tan(açı) · en / boy
        const slope = t * aspect + persp * (y0 - 0.5);
        const cy = y0 + slope * (cx - 0.5) + (rnd() - 0.5) * h * 0.2, bh = h + Math.abs(slope) * w;
        lines.push({ text, x: cx - w / 2, y: cy - bh / 2, w, h: bh, slope: t * aspect + (rnd() - 0.5) * 0.01 });
      });
    }
    const got = linesToText(lines.sort(() => rnd() - 0.5)).split('\n');
    want.forEach((r, i) => hit(rows, errors, got[i] === r, `${deg.toFixed(1)}° yamukluk ${persp.toFixed(2)}: "${got[i]}" ("${r}")`));
  }
  return { rows, errors };
}
