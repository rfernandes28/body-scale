import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

export interface PuntoGrafica {
  fecha: string;
  valor: number;
}

interface Props {
  datos: PuntoGrafica[];
  color?: string;
  height?: number;
  unidad?: string;
}

function xLabel(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const cpx = (p0.x + p1.x) / 2;
    d += ` C${cpx.toFixed(1)},${p0.y.toFixed(1)} ${cpx.toFixed(1)},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  }
  return d;
}

export function GraficoLinea({ datos, color = '#34C759', height = 200, unidad = '' }: Props) {
  const [width, setWidth] = useState(300);

  if (datos.length < 2) return null;

  const PAD_L = 44;
  const PAD_R = 12;
  const PAD_T = 28;
  const PAD_B = 36;

  const chartW = width - PAD_L - PAD_R;
  const chartH = height - PAD_T - PAD_B;

  const valores = datos.map(d => d.valor);
  const rawMin = Math.min(...valores);
  const rawMax = Math.max(...valores);
  const rawRange = rawMax - rawMin || Math.abs(rawMin) * 0.1 || 1;

  const minV = rawMin - rawRange * 0.18;
  const maxV = rawMax + rawRange * 0.18;
  const range = maxV - minV;

  const toX = (i: number) =>
    PAD_L + (datos.length === 1 ? chartW / 2 : (i / (datos.length - 1)) * chartW);
  const toY = (v: number) => PAD_T + chartH - ((v - minV) / range) * chartH;

  const pts = datos.map((d, i) => ({ x: toX(i), y: toY(d.valor) }));
  const linePath = smoothPath(pts);
  const areaPath =
    linePath +
    ` L${pts[pts.length - 1].x.toFixed(1)},${(PAD_T + chartH).toFixed(1)}` +
    ` L${pts[0].x.toFixed(1)},${(PAD_T + chartH).toFixed(1)} Z`;

  // 4 evenly spaced Y gridlines
  const grids = [0, 1, 2, 3].map(i => minV + (range * i) / 3);

  // X labels: first, middle, last
  const xIdxs = datos.length <= 4
    ? datos.map((_, i) => i)
    : [0, Math.floor((datos.length - 1) / 2), datos.length - 1];

  const showLabels = datos.length <= 14;

  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={`grad_${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.22" />
            <Stop offset="1" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {/* Gridlines */}
        {grids.map((v, i) => (
          <Path
            key={i}
            d={`M${PAD_L},${toY(v).toFixed(1)} L${(PAD_L + chartW).toFixed(1)},${toY(v).toFixed(1)}`}
            stroke="#CBD5E1"
            strokeWidth={0.5}
          />
        ))}

        {/* Y labels */}
        {grids.map((v, i) => (
          <SvgText key={`y${i}`} x={PAD_L - 5} y={toY(v) + 4} textAnchor="end" fontSize={10} fill="#94A3B8">
            {rawRange > 20 ? Math.round(v) : v.toFixed(1)}
          </SvgText>
        ))}

        {/* Area fill */}
        <Path d={areaPath} fill={`url(#grad_${color.replace('#', '')})`} />

        {/* Line */}
        <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />

        {/* Dots + value labels */}
        {pts.map((p, i) => (
          <G key={`pt${i}`}>
            {showLabels && (
              <SvgText
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                fontSize={10}
                fontWeight="600"
                fill={color}
              >
                {datos[i].valor.toFixed(1)}
              </SvgText>
            )}
            <Circle cx={p.x} cy={p.y} r={4} fill="#fff" stroke={color} strokeWidth={2} />
          </G>
        ))}

        {/* X axis labels */}
        {xIdxs.map(i => (
          <SvgText
            key={`x${i}`}
            x={toX(i)}
            y={height - 4}
            textAnchor="middle"
            fontSize={10}
            fill="#94A3B8"
          >
            {xLabel(datos[i].fecha)}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}
