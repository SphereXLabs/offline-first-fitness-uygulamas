/**
 * Yemek fotoğrafı eşleme: cihazdaki görüntü modelinin çıkardığı vektörü, önceden hesaplanmış
 * yemek etiketleriyle karşılaştırır (SigLIP2; bkz. scripts/food_labels.py).
 */
export interface LabelFile { dim: number; ids: string[]; bias: number[]; scale: number[]; data: string }
interface Labels { dim: number; ids: string[]; bias: number[]; scale: number[]; m: Int8Array }

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function decode(s: string): Int8Array {
  const map = new Uint8Array(128);
  for (let i = 0; i < 64; i++) map[B64.charCodeAt(i)] = i;
  const len = (s.length * 3) / 4 - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
  const out = new Uint8Array(len);
  for (let i = 0, j = 0; i < s.length; i += 4) {
    const v = (map[s.charCodeAt(i)] << 18) | (map[s.charCodeAt(i + 1)] << 12) | (map[s.charCodeAt(i + 2)] << 6) | map[s.charCodeAt(i + 3)];
    out[j++] = v >> 16;
    if (j < len) out[j++] = v >> 8;
    if (j < len) out[j++] = v;
  }
  return new Int8Array(out.buffer);
}
export const loadLabels = (f: LabelFile): Labels => ({ dim: f.dim, ids: f.ids, bias: f.bias, scale: f.scale, m: decode(f.data) });

/** Her besinin en iyi etiket puanı. */
function scores(l: Labels, vector: number[]): Map<string, number> {
  const norm = Math.hypot(...vector);
  const best = new Map<string, number>();
  l.ids.forEach((id, k) => {
    let sum = 0;
    for (let i = 0, o = k * l.dim; i < l.dim; i++) sum += l.m[o + i] * vector[i];
    const s = (sum * l.scale[k]) / norm + l.bias[k];
    if (s > (best.get(id) ?? -1)) best.set(id, s);
  });
  return best;
}

export interface PhotoGuess { id: string; score: number }
export interface PhotoResult { food: boolean; guesses: PhotoGuess[]; /** Birinci ile ikinci arasındaki fark belirgin */ clear: boolean }
const NONE = '_no';
/** vectors[0] fotoğrafın tamamı, kalanlar köşe kırpımları (tabaktaki ikinci yemeği yakalamak için). */
export function classifyFood(l: Labels, vectors: number[][], limit = 8): PhotoResult {
  const [full, ...crops] = vectors.map((v) => scores(l, v));
  const merged = new Map(full);
  for (const c of crops) for (const [id, s] of c) if (id !== NONE && s - 0.03 > (merged.get(id) ?? -1)) merged.set(id, s - 0.03);
  const list = [...merged].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score);
  const guesses = list.filter((g) => g.id !== NONE).slice(0, limit);
  return { food: list[0]?.id !== NONE && (guesses[0]?.score ?? 0) > 0.07, guesses, clear: guesses.length > 1 && guesses[0].score - guesses[1].score > 0.03 };
}
