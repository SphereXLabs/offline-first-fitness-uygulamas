import type { OcrLine, Page } from '@/services/reader';

interface Cell { text: string; x: number; w: number; h: number; cx: number; cy: number }

/**
 * Sayfanın eğimi: y ekseni boyunca doğrusal değişen satır eğimi (perspektif), [ortadaki, değişim].
 * Yazının kendi eğiminden başlar, yan yana hücreleri en iyi hizalayan küçük düzeltmeyi arar.
 */
function skew(cells: Cell[], start: number): [number, number] {
  const pairs: [number, number, number, number][] = [];
  for (const a of cells) for (const b of cells) {
    const dx = b.cx - a.cx;
    if (b.x <= a.x + a.w * 0.9 || Math.abs(b.cy - a.cy - start * dx) > 4 * Math.min(a.h, b.h)) continue;
    pairs.push([dx, b.cy - a.cy, (a.cy + b.cy) / 2 - 0.5, Math.min(a.h, b.h)]);
  }
  // Arama yüzlerce eğimi bütün çiftlerle dener; düz sayı dizileri ve erken vazgeçme uzun sayfayı hızlandırır, sonucu değiştirmez
  const n = pairs.length, flat = new Float64Array(n * 4);
  pairs.forEach((p, j) => flat.set(p, j * 4));
  let best: [number, number] = [start, 0], top = -1;
  for (let i = -16; i <= 16; i++) for (let k = -8; k <= 8; k++) {
    const s = start + i * 0.0025, d = k * 0.01;
    // Eşit durumda yazının kendi eğimine yakın olan kazanır; yoksa komşu satıra kayabilir
    const weight = 1 - 0.012 * Math.abs(i) - 0.012 * Math.abs(k);
    const need = top / weight - 1e-6;
    let score = 0, j = 0;
    // Bir çift en çok 1 puan getirir: kalanların hepsi tam uysa bile en iyiyi geçemiyorsa bırak
    for (; j < n; j++) {
      if ((j & 63) === 0 && score + (n - j) < need) break;
      const o = j * 4, e = 1 - Math.abs(flat[o + 1] - (s + d * flat[o + 2]) * flat[o]) / (0.5 * flat[o + 3]);
      if (e > 0) score += e;
    }
    if (j === n && score * weight > top) { top = score * weight; best = [s, d]; }
  }
  return best;
}

/**
 * OCR satır parçalarını okuma sırasına dizer. Tablo sütunları ayrı parçalar olarak gelir;
 * aynı satırdaki parçalar, sayfa eğik çekilmiş olsa da tek satırda sekme ile birleştirilir.
 */
export function linesToText(lines: OcrLine[]): string {
  const slopes = lines.filter((l) => l.slope != null && l.text.length > 3).map((l) => l.slope!).sort((a, b) => a - b);
  const start = slopes.length ? slopes[slopes.length >> 1] : 0;
  const cells = lines.map((l) => ({ text: l.text.trim(), x: l.x, w: l.w, h: Math.max(l.h * 0.4, l.h - Math.abs(start) * l.w), cx: l.x + l.w / 2, cy: l.y + l.h / 2 }));
  const [s, d] = skew(cells, start);
  const flat = cells.map((c) => ({ ...c, y: c.cy - (s + d * (c.cy - 0.5)) * (c.cx - 0.5) })).sort((a, b) => a.y - b.y);
  const rows: { mid: number; h: number; cells: typeof flat }[] = [];
  for (const c of flat) {
    // Yatayda çakışan iki parça aynı satırda olamaz
    const row = rows.filter((r) => Math.abs(r.mid - c.y) < Math.min(r.h, c.h) * 0.6 && !r.cells.some((o) => c.x < o.x + o.w * 0.9 && o.x < c.x + c.w * 0.9))
      .sort((a, b) => Math.abs(a.mid - c.y) - Math.abs(b.mid - c.y))[0];
    if (row) {
      row.cells.push(c);
      row.mid = row.cells.reduce((n, o) => n + o.y, 0) / row.cells.length;
    } else rows.push({ mid: c.y, h: c.h, cells: [c] });
  }
  return rows.map((r) => r.cells.sort((a, b) => a.x - b.x).map((c) => c.text).join('\t')).join('\n');
}

export const pagesToText = (pages: Page[]) => pages.map((p) => ('text' in p ? p.text : linesToText(p.lines))).join('\n').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
