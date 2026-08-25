import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';

/** Lightweight charts (§36, §38, §52). Pure SVG, theme-aware, no external chart lib. */

export interface Point {
  label: string;
  value: number;
}

export function LineTrend({ data, height = 140, color }: { data: Point[]; height?: number; color?: string }) {
  const { colors, spacing } = useTheme();
  const stroke = color ?? colors.accent;
  const width = 320;
  const pad = 12;
  if (data.length < 2) {
    return <Text variant="caption" color={colors.textMuted}>Dados insuficientes para o gráfico.</Text>;
  }
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = (width - pad * 2) / (data.length - 1);
  const x = (i: number) => pad + i * stepX;
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const path = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(d.value)}`).join(' ');

  return (
    <View>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke={colors.border} strokeWidth={1} />
        <Path d={path} stroke={stroke} strokeWidth={2.5} fill="none" />
        {data.map((d, i) => (
          <Circle key={i} cx={x(i)} cy={y(d.value)} r={3.5} fill={stroke} />
        ))}
      </Svg>
    </View>
  );
}

export function BarChart({ data, height = 140, color }: { data: Point[]; height?: number; color?: string }) {
  const { colors } = useTheme();
  const fill = color ?? colors.accent;
  const width = 320;
  const pad = 12;
  if (data.length === 0) {
    return <Text variant="caption" color={colors.textMuted}>Sem dados ainda.</Text>;
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  const gap = 6;
  const barW = (width - pad * 2 - gap * (data.length - 1)) / data.length;
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {data.map((d, i) => {
        const h = (d.value / max) * (height - pad * 2);
        return <Rect key={i} x={pad + i * (barW + gap)} y={height - pad - h} width={barW} height={h} rx={3} fill={fill} opacity={0.85} />;
      })}
    </Svg>
  );
}
