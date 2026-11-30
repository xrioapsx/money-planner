import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { formatShort, shortDate } from '../lib/format';
import { colors } from '../lib/theme';

export interface Slice {
  value: number;
  color: string;
}

function arcPath(cx: number, cy: number, r: number, start: number, end: number) {
  const x1 = cx + r * Math.sin(start);
  const y1 = cy - r * Math.cos(start);
  const x2 = cx + r * Math.sin(end);
  const y2 = cy - r * Math.cos(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

export function DonutChart({ data, size = 170, centerTop, centerBottom }: { data: Slice[]; size?: number; centerTop?: string; centerBottom?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = size / 2;
  const inner = r * 0.62;
  let angle = 0;
  const slices = data.filter((d) => d.value > 0);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {total === 0 ? (
          <Circle cx={r} cy={r} r={r} fill={colors.track} />
        ) : slices.length === 1 ? (
          <Circle cx={r} cy={r} r={r} fill={slices[0].color} />
        ) : (
          slices.map((d, i) => {
            const start = angle;
            angle += (d.value / total) * Math.PI * 2;
            return <Path key={i} d={arcPath(r, r, r, start, angle)} fill={d.color} stroke="#fff" strokeWidth={1.5} />;
          })
        )}
        <Circle cx={r} cy={r} r={inner} fill={colors.card} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        {centerTop && <Text style={{ fontSize: 12, color: colors.muted }}>{centerTop}</Text>}
        {centerBottom && <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{centerBottom}</Text>}
      </View>
    </View>
  );
}

/** Balance-over-time line with a red zero line when the balance dips below 0. */
export function BalanceLineChart({ points, height = 170 }: { points: { date: string; balance: number }[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const padL = 46;
  const padB = 22;
  const padT = 10;
  const values = points.map((p) => p.balance);
  let min = Math.min(0, ...values);
  let max = Math.max(...values, 0);
  if (max === min) max = min + 1;
  const range = max - min;
  min -= range * 0.05;
  max += range * 0.05;

  const w = Math.max(1, width - padL - 4);
  const h = height - padB - padT;
  const x = (i: number) => padL + (points.length <= 1 ? 0 : (i / (points.length - 1)) * w);
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * h;

  // Step line: balance changes on the day an event happens.
  let d = '';
  points.forEach((p, i) => {
    if (i === 0) d += `M ${x(0)} ${y(p.balance)}`;
    else d += ` L ${x(i)} ${y(points[i - 1].balance)} L ${x(i)} ${y(p.balance)}`;
  });
  const area = `${d} L ${x(points.length - 1)} ${y(min)} L ${x(0)} ${y(min)} Z`;
  const ticks = [max - (max - min) * 0.05, (max + min) / 2, min + (max - min) * 0.05];
  const showZero = min < 0;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {width > 0 && points.length > 0 && (
        <>
          <Svg width={width} height={height}>
            {ticks.map((t, i) => (
              <Line key={i} x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke={colors.border} strokeWidth={1} />
            ))}
            {showZero && (
              <>
                <Rect x={padL} y={y(0)} width={w} height={Math.max(0, y(min) - y(0))} fill={colors.expense} opacity={0.06} />
                <Line x1={padL} x2={width} y1={y(0)} y2={y(0)} stroke={colors.expense} strokeDasharray="4 4" strokeWidth={1} />
              </>
            )}
            <Path d={area} fill={colors.primary} opacity={0.08} />
            <Path d={d} stroke={colors.primary} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
          </Svg>
          {ticks.map((t, i) => (
            <Text key={i} style={[cs.axis, { top: y(t) - 8, left: 0, width: padL - 6, textAlign: 'right' }]}>
              {formatShort(t)}
            </Text>
          ))}
          <Text style={[cs.axis, { bottom: 0, left: padL }]}>{shortDate(points[0].date)}</Text>
          <Text style={[cs.axis, { bottom: 0, right: 0 }]}>{shortDate(points[points.length - 1].date)}</Text>
        </>
      )}
    </View>
  );
}

/** Grouped income/outcome bars per month. */
export function MonthBars({ data }: { data: { label: string; income: number; expense: number; active?: boolean }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const H = 110;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: H + 22 }}>
      {data.map((d, i) => (
        <View key={i} style={{ alignItems: 'center', flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: H }}>
            <View style={[cs.bar, { height: Math.max(2, (d.income / max) * H), backgroundColor: colors.income, opacity: d.active ? 1 : 0.55 }]} />
            <View style={[cs.bar, { height: Math.max(2, (d.expense / max) * H), backgroundColor: colors.expense, opacity: d.active ? 1 : 0.55 }]} />
          </View>
          <Text style={[cs.barLabel, d.active && { color: colors.text, fontWeight: '700' }]}>{d.label}</Text>
        </View>
      ))}
    </View>
  );
}

const cs = StyleSheet.create({
  axis: { position: 'absolute', fontSize: 10, color: colors.faint },
  bar: { width: 10, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barLabel: { fontSize: 11, color: colors.muted, marginTop: 6 },
});
