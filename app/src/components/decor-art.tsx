import { forwardRef } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { ViewRef } from './invite-card';

export type DecorScene = 'arch' | 'balloons' | 'table' | 'lights' | 'seating' | 'neon' | 'cake' | 'booth' | 'canopy' | 'entrance';

/**
 * A small illustration of a decor idea, drawn like the invite cards: one scene per kind of setup,
 * coloured with the idea's palette [background, main, second, accent]. 3:2, scales to any width.
 */
export const DecorArt = forwardRef<ViewRef, { scene: string; pal: string[]; width: number; radius?: number }>(function DecorArt({ scene, pal, width, radius = 16 }, ref) {
  const [bg, a, b, c] = pal;
  const h = Math.round(width * 2 / 3);
  const dark = luminance(bg) < 0.35;
  const floor = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
  return <View ref={ref} collapsable={false} style={{ width, height: h, borderRadius: radius, overflow: 'hidden', backgroundColor: bg }}>
    <Svg width={width} height={h} viewBox="0 0 300 200">
      <Defs>
        <LinearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={bg} /><Stop offset="1" stopColor={dark ? '#000' : '#fff'} stopOpacity={dark ? 0.25 : 0.35} /></LinearGradient>
      </Defs>
      <Rect width="300" height="200" fill="url(#wall)" />
      <Rect y="150" width="300" height="50" fill={floor} />
      {SCENES[scene as DecorScene]?.({ a, b, c, bg, dark }) ?? SCENES.arch({ a, b, c, bg, dark })}
    </Svg>
  </View>;
});

type P = { a: string; b: string; c: string; bg: string; dark: boolean };

const SCENES: Record<DecorScene, (p: P) => React.ReactNode> = {
  arch: ({ a, b, c }) => <G>
    <Path d="M95 160 V85 a55 55 0 0 1 110 0 V160" fill="none" stroke={a} strokeWidth="12" strokeLinecap="round" />
    <Path d="M95 160 V85 a55 55 0 0 1 110 0 V160" fill="none" stroke={c} strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
    {[[92, 70, 16, b], [104, 50, 13, c], [120, 38, 11, b], [84, 92, 12, c], [208, 132, 14, b], [200, 150, 10, c], [214, 112, 9, a]].map(([x, y, r, f], i) =>
      <Circle key={i} cx={x as number} cy={y as number} r={r as number} fill={f as string} opacity={0.92} />)}
    {[0, 1, 2, 3, 4].map(i => <Path key={i} d={`M${86 + i * 6} ${60 + i * 9} q-14 -6 -20 -22`} stroke={b} strokeWidth="2.5" fill="none" />)}
    <Rect x="128" y="150" width="44" height="10" rx="3" fill={b} opacity={0.7} />
    <Ellipse cx="150" cy="172" rx="80" ry="8" fill={a} opacity={0.25} />
  </G>,

  balloons: ({ a, b, c }) => {
    const pts = Array.from({ length: 22 }, (_, i) => {
      const t = i / 21;
      return { x: 30 + t * 240, y: 40 + Math.sin(t * Math.PI) * -10 + t * 90, r: 10 + ((i * 7) % 5) * 3, f: [a, b, c][i % 3] };
    });
    return <G>
      {pts.map((p, i) => <G key={i}>
        <Circle cx={p.x} cy={p.y} r={p.r} fill={p.f} />
        <Ellipse cx={p.x - p.r * 0.35} cy={p.y - p.r * 0.35} rx={p.r * 0.22} ry={p.r * 0.32} fill="#fff" opacity={0.45} />
      </G>)}
      {[60, 120, 190].map((x, i) => <G key={'l' + i}>
        <Ellipse cx={x} cy={150 + (i % 2) * 6} rx="12" ry="15" fill={[b, c, a][i]} />
        <Line x1={x} y1={165 + (i % 2) * 6} x2={x + 4} y2={190} stroke={[b, c, a][i]} strokeWidth="1.2" />
      </G>)}
    </G>;
  },

  table: ({ a, b, c, dark }) => <G>
    <Path d="M40 120 H260 L290 175 H10 Z" fill={dark ? '#ffffff' : '#fff'} opacity={dark ? 0.12 : 0.9} />
    <Path d="M135 120 H165 L185 175 H115 Z" fill={b} opacity={0.75} />
    {[[70, 126, 0.8], [110, 130, 1], [190, 130, 1], [230, 126, 0.8], [150, 140, 1.2]].map(([x, y, s], i) => <G key={i}>
      <Rect x={x - 5 * s} y={y - 22 * s} width={10 * s} height={22 * s} rx={2} fill={a} />
      <Ellipse cx={x} cy={y - 26 * s} rx={3 * s} ry={5 * s} fill={c} />
      <Circle cx={x} cy={y - 26 * s} r={10 * s} fill={c} opacity={0.18} />
    </G>)}
    {[90, 210].map((x, i) => <G key={'v' + i}>
      <Path d={`M${x - 8} 136 h16 l-3 14 h-10 z`} fill={b} />
      <Circle cx={x - 5} cy={128} r="6" fill={a} /><Circle cx={x + 5} cy={126} r="6" fill={c} /><Circle cx={x} cy={121} r="5" fill={b} />
    </G>)}
    <Rect x="10" y="175" width="280" height="6" fill={a} opacity={0.4} />
  </G>,

  lights: ({ a, b, c }) => <G>
    {[0, 1, 2, 3].map(row => {
      const y = 20 + row * 26;
      const d = `M-10 ${y} Q150 ${y + 50} 310 ${y}`;
      return <G key={row}>
        <Path d={d} stroke={b} strokeWidth="1.2" fill="none" opacity={0.7} />
        {Array.from({ length: 12 }, (_, i) => {
          const t = (i + 0.5) / 12; const x = -10 + t * 320; const yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + 50) + t * t * y;
          return <G key={i}><Circle cx={x} cy={yy + 3} r="7" fill={a} opacity={0.25} /><Circle cx={x} cy={yy + 3} r="2.8" fill={i % 4 === 0 ? c : a} /></G>;
        })}
      </G>;
    })}
    <Rect x="105" y="125" width="90" height="30" rx="6" fill={b} opacity={0.5} />
    {[120, 150, 180].map(x => <Circle key={x} cx={x} cy={120} r="5" fill={c} />)}
  </G>,

  seating: ({ a, b, c }) => <G>
    <Ellipse cx="150" cy="160" rx="130" ry="30" fill={b} opacity={0.45} />
    <Ellipse cx="150" cy="160" rx="110" ry="22" fill="none" stroke={c} strokeWidth="2" strokeDasharray="4 5" opacity={0.6} />
    <Rect x="110" y="138" width="80" height="18" rx="5" fill={c} />
    <Rect x="118" y="156" width="6" height="10" fill={c} /><Rect x="176" y="156" width="6" height="10" fill={c} />
    {[[50, 140, a], [80, 168, b], [210, 140, a], [235, 168, b], [150, 178, a]].map(([x, y, f], i) =>
      <G key={i}><Rect x={(x as number) - 22} y={(y as number) - 12} width="44" height="24" rx="11" fill={f as string} /><Line x1={(x as number) - 14} y1={y as number} x2={(x as number) + 14} y2={y as number} stroke="#fff" strokeWidth="1.5" opacity={0.4} /></G>)}
    {[130, 150, 170].map(x => <G key={x}><Rect x={x - 3} y="128" width="6" height="10" fill="#fff" opacity={0.9} /><Ellipse cx={x} cy="124" rx="2" ry="3.5" fill={a} /></G>)}
    <Path d="M30 120 q10 -40 0 -70 M30 120 q-14 -30 -6 -58 M30 120 q16 -28 18 -50" stroke={c} strokeWidth="3" fill="none" />
    <Path d="M18 120 h24 l-4 22 h-16 z" fill={b} />
  </G>,

  neon: ({ a, b, c }) => <G>
    <Path d="M70 80 q20 -40 40 0 t40 0 t40 0 t40 0" stroke={a} strokeWidth="14" fill="none" opacity={0.18} strokeLinecap="round" />
    <Path d="M70 80 q20 -40 40 0 t40 0 t40 0 t40 0" stroke={a} strokeWidth="4" fill="none" strokeLinecap="round" />
    <Path d="M150 120 c-12 -14 -30 -2 -18 12 l18 16 l18 -16 c12 -14 -6 -26 -18 -12 z" fill="none" stroke={b} strokeWidth="12" opacity={0.18} />
    <Path d="M150 120 c-12 -14 -30 -2 -18 12 l18 16 l18 -16 c12 -14 -6 -26 -18 -12 z" fill="none" stroke={b} strokeWidth="3.5" />
    <Path d="M250 160 q-4 -40 8 -64 M250 160 q12 -30 26 -40 M250 160 q-20 -24 -28 -50" stroke={c} strokeWidth="4" fill="none" opacity={0.8} />
    <Rect x="238" y="158" width="24" height="22" rx="3" fill={c} opacity={0.8} />
    <Rect x="40" y="165" width="70" height="10" rx="5" fill={b} opacity={0.5} />
  </G>,

  cake: ({ a, b, c, dark }) => <G>
    <Path d="M60 150 H240 L255 185 H45 Z" fill={dark ? '#fff' : '#fff'} opacity={dark ? 0.14 : 0.85} />
    <Path d="M60 150 H240 v8 q-15 10 -30 0 q-15 10 -30 0 q-15 10 -30 0 q-15 10 -30 0 q-15 10 -30 0 q-15 10 -30 0 z" fill={b} opacity={0.7} />
    <Rect x="142" y="128" width="16" height="22" fill={c} />
    <Rect x="105" y="104" width="90" height="38" rx="6" fill={a} />
    <Rect x="120" y="70" width="60" height="36" rx="6" fill={a} />
    <Path d="M120 76 q7 10 14 0 q7 10 16 0 q7 10 14 0 q7 10 16 0 v-2 h-60 z" fill={c} />
    <Path d="M105 110 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 16 0 q8 10 16 0 q5 6 10 0 v-6 h-90 z" fill={c} opacity={0.85} />
    {[134, 150, 166].map(x => <G key={x}><Rect x={x - 2} y="54" width="4" height="16" fill={b} /><Ellipse cx={x} cy="50" rx="3" ry="5" fill="#FFC93C" /><Circle cx={x} cy="50" r="9" fill="#FFC93C" opacity={0.2} /></G>)}
    {[[40, 60, a], [262, 50, b], [250, 100, c], [48, 110, b]].map(([x, y, f], i) => <Rect key={i} x={x as number} y={y as number} width="6" height="10" rx="1" fill={f as string} transform={`rotate(${i * 35} ${x} ${y})`} />)}
  </G>,

  booth: ({ a, b, c }) => <G>
    <Rect x="60" y="22" width="180" height="128" rx="6" fill={b} opacity={0.3} />
    {Array.from({ length: 6 }, (_, i) => <Line key={i} x1={60 + i * 36} y1="22" x2={60 + i * 36} y2="150" stroke={b} strokeWidth="10" opacity={0.25} />)}
    <Rect x="60" y="22" width="180" height="128" rx="6" fill="none" stroke={a} strokeWidth="10" />
    <Path d="M110 150 v-40 q40 -30 80 0 v40" fill={c} opacity={0.9} />
    <Rect x="120" y="120" width="60" height="18" rx="6" fill={a} opacity={0.6} />
    <G transform="translate(20 70)"><Circle cx="0" cy="0" r="9" fill="none" stroke={a} strokeWidth="3" /><Circle cx="22" cy="0" r="9" fill="none" stroke={a} strokeWidth="3" /><Line x1="9" y1="0" x2="13" y2="0" stroke={a} strokeWidth="3" /><Line x1="11" y1="9" x2="11" y2="70" stroke={c} strokeWidth="2" /></G>
    <G transform="translate(262 80)"><Path d="M-16 0 q8 -10 16 0 q8 -10 16 0 q-8 8 -16 2 q-8 6 -16 -2 z" fill={c} /><Line x1="0" y1="4" x2="0" y2="60" stroke={a} strokeWidth="2" /></G>
    <Rect x="100" y="168" width="100" height="8" rx="4" fill={a} opacity={0.3} />
  </G>,

  canopy: ({ a, b, c }) => <G>
    <Path d="M0 0 H300 V18 Q225 70 150 18 Q75 70 0 18 Z" fill={a} />
    <Path d="M0 0 H300 V10 Q260 45 225 12 Q190 45 150 10 Q110 45 75 12 Q40 45 0 10 Z" fill={b} opacity={0.85} />
    <Path d="M0 0 V170 Q20 120 14 0 Z" fill={a} opacity={0.9} /><Path d="M300 0 V170 Q280 120 286 0 Z" fill={a} opacity={0.9} />
    <Path d="M90 0 L60 150 H120 Z" fill={c} opacity={0.14} /><Path d="M210 0 L180 150 H240 Z" fill={c} opacity={0.14} />
    <Rect x="40" y="148" width="220" height="16" rx="3" fill={b} />
    <Rect x="40" y="164" width="220" height="8" fill={a} opacity={0.6} />
    {Array.from({ length: 9 }, (_, i) => <Circle key={i} cx={50 + i * 25} cy="156" r="2.5" fill={c} />)}
  </G>,

  entrance: ({ a, b, c, dark }) => <G>
    <Rect x="90" y="30" width="120" height="130" rx="4" fill={dark ? '#000' : '#fff'} opacity={dark ? 0.35 : 0.6} />
    <Rect x="90" y="30" width="120" height="130" rx="4" fill="none" stroke={c} strokeWidth="6" />
    <Path d="M86 34 Q150 56 214 34" stroke={c} strokeWidth="1.5" fill="none" />
    {Array.from({ length: 13 }, (_, i) => {
      const t = i / 12; const x = 86 + t * 128; const y = 34 + Math.sin(t * Math.PI) * 11;
      return <G key={i}><Path d={`M${x} ${y} l-4 12 h8 z`} fill={c} opacity={0.8} /><Circle cx={x} cy={y} r="6" fill={i % 2 ? a : b} /></G>;
    })}
    {[94, 206].map(x => <G key={x}>{Array.from({ length: 7 }, (_, i) => <Circle key={i} cx={x} cy={46 + i * 15} r="5" fill={i % 2 ? b : a} />)}</G>)}
    <Path d="M120 160 H180 L230 200 H70 Z" fill={b} opacity={0.75} />
    <Path d="M126 160 H174 L214 200 H86 Z" fill="none" stroke={a} strokeWidth="2" opacity={0.6} />
    <G transform="translate(250 110)"><Path d="M-14 50 L0 0 L14 50" stroke={c} strokeWidth="2.5" fill="none" /><Rect x="-18" y="6" width="36" height="26" rx="3" fill={dark ? '#fff' : '#fff'} opacity={0.9} /><Line x1="-10" y1="15" x2="10" y2="15" stroke={a} strokeWidth="2" /><Line x1="-8" y1="22" x2="8" y2="22" stroke={c} strokeWidth="1.5" /></G>
  </G>,
};

function luminance(hex: string) {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
