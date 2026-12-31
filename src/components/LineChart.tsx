import { t } from '@/i18n';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { fmtDay, fmtShort, fromDay } from '@/domain/dates';
import { fmtNum } from '@/domain/text';
import { C, FONT } from './theme';
import { T } from './ui';

const H = 170;
const PAD = { l: 44, r: 14, t: 14, b: 26 };

function niceTicks(min: number, max: number) {
  const span = max - min || Math.max(Math.abs(max) * 0.1, 1);
  const raw = span / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw)!;
  const start = Math.floor(min / step) * step;
  const ticks = [start];
  while (ticks.at(-1)! < max || ticks.length < 3) ticks.push(start + step * ticks.length);
  return ticks;
}

/** Tek serili zaman grafiği (eski → yeni). Dokununca en yakın noktayı okur; tüm değerler alttaki listede de vardır. */
export function LineChart({ points, unit }: { points: { date: string; value: number }[]; unit: string }) {
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked != null && picked < points.length ? picked : points.length - 1;
  const current = points[index];

  const ticks = niceTicks(Math.min(...points.map((p) => p.value)), Math.max(...points.map((p) => p.value)));
  const [lo, hi] = [ticks[0], ticks.at(-1)!];
  const times = points.map((p) => fromDay(p.date).getTime());
  const [t0, t1] = [times[0], times.at(-1)!];
  const x = (i: number) => (t1 === t0 ? (PAD.l + width - PAD.r) / 2 : PAD.l + ((times[i] - t0) / (t1 - t0)) * (width - PAD.l - PAD.r));
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const pick = (px: number) => setPicked(points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0));

  return (
    <View style={{ gap: 4 }}>
      <T v="small">
        <T v="number">{fmtNum(current.value)}</T> {unit} · {fmtDay(current.date)}
      </T>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        accessible
        accessibilityLabel={t('Grafik: {0} kayıt. İlk {1}, son {2} {3}', points.length, fmtNum(points[0].value), fmtNum(points.at(-1)!.value), unit)}
      >
        {width > 0 && (
          <Svg width={width} height={H} pointerEvents="none">
            {ticks.map((t) => (
              <Line key={t} x1={PAD.l} x2={width - PAD.r} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth={1} />
            ))}
            {ticks.map((t) => (
              <SvgText key={t} x={PAD.l - 8} y={y(t) + 4} fill={C.dim} fontSize={13} fontFamily={FONT.semi} textAnchor="end">{fmtNum(t)}</SvgText>
            ))}
            <SvgText x={PAD.l} y={H - 6} fill={C.dim} fontSize={13} fontFamily={FONT.semi}>{fmtShort(points[0].date)}</SvgText>
            {t1 !== t0 && <SvgText x={width - PAD.r} y={H - 6} fill={C.dim} fontSize={13} fontFamily={FONT.semi} textAnchor="end">{fmtShort(points.at(-1)!.date)}</SvgText>}
            <Line x1={x(index)} x2={x(index)} y1={PAD.t} y2={H - PAD.b} stroke={C.faint} strokeWidth={1} />
            <Path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.value)}`).join(' ')} stroke={C.blue} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <Circle cx={x(index)} cy={y(current.value)} r={5} fill={C.blue} stroke={C.surface} strokeWidth={2} />
          </Svg>
        )}
      </View>
    </View>
  );
}
