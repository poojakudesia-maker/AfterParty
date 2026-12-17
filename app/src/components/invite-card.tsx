import React, { forwardRef } from 'react';
import { Text, View, type TextStyle } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { InviteTemplate } from '@/lib/types';

export type ViewRef = React.ComponentRef<typeof View>;

/**
 * Draws one of the catalog's invite designs at any width (5:7 card).
 * Layout gives the structure, palette/fonts/deco come from the template, and the words come from the event,
 * so the same design reads differently for a birthday, a wedding or a party.
 */
export type InviteEvent = { type: string; starts_at: string; venue: { name: string; area: string | null } | null; coverUrl?: string | null; emoji?: string };
type Props = { tpl: InviteTemplate; e: InviteEvent; title: string; width: number };

const W = 300, H = 420;

const WORDS: Record<string, { kicker: string; script: string }> = {
  birthday: { kicker: "YOU'RE INVITED TO", script: 'a birthday celebration' },
  wedding: { kicker: 'TOGETHER WITH THEIR FAMILIES', script: 'request the pleasure of your company' },
  party: { kicker: "LET'S PARTY", script: "it's going to be a night" },
  other: { kicker: 'JOIN US FOR', script: 'a little celebration' },
};

const SHORT: Record<string, string> = { birthday: "let's celebrate!", wedding: 'save the date', party: 'see you there!', other: "you're invited" };

export const InviteCard = forwardRef<ViewRef, Props>(function InviteCard({ tpl, e, title, width }, ref) {
  const u = width / W;
  const s = (n: number) => n * u;
  const words = WORDS[e.type] ?? WORDS.other;
  const d = new Date(e.starts_at);
  const date = d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
  const venue = e.venue ? [e.venue.name, e.venue.area].filter(Boolean).join(', ') : 'Venue to be announced';
  const { pal, fonts } = tpl;
  const rnd = seeded(tpl.id);

  const titleSize = (base: number) => {
    const n = title.length;
    let k = n <= 14 ? 1 : n <= 22 ? 0.84 : n <= 32 ? 0.7 : 0.58;
    if (fonts.display.startsWith('Monoton')) k *= 0.72;
    if (fonts.display.startsWith('BebasNeue')) k *= 1.22;
    return s(base * k);
  };
  const T = (st: TextStyle & { f?: 'display' | 'script' | 'body' }, children: React.ReactNode, lines = 3) => {
    const { f = 'body', ...rest } = st;
    return <Text numberOfLines={lines} style={{ fontFamily: fonts[f], textAlign: 'center', color: pal.ink, ...rest }}>{children}</Text>;
  };
  const kicker = (color = pal.ink) => T({ fontSize: s(9.5), letterSpacing: s(2.2), color }, words.kicker, 2);
  const script = (color = pal.accent, size = 20) => T({ f: 'script', fontSize: s(size), color, lineHeight: s(size * 1.35) }, words.script, 2);
  const titleT = (color = pal.ink, base = 38, lines = 3) => T({ f: 'display', fontSize: titleSize(base), lineHeight: titleSize(base) * 1.12, color }, title, lines);
  const details = (color = pal.ink, rule = pal.accent) => <View style={{ alignItems: 'center', gap: s(3) }}>
    <View style={{ width: s(36), height: Math.max(1, s(1.5)), backgroundColor: rule, marginBottom: s(4) }} />
    {T({ fontSize: s(11), letterSpacing: s(1.4), color }, date.toUpperCase(), 2)}
    {T({ fontSize: s(13), color, fontFamily: fonts.display.startsWith('Monoton') ? fonts.body : fonts.display }, time, 1)}
    {T({ fontSize: s(10.5), color, opacity: 0.9 }, venue, 2)}
  </View>;
  const rsvp = (color = pal.ink) => T({ fontSize: s(8), letterSpacing: s(1.6), color, opacity: 0.75 }, 'RSVP ON AFTERPARTY', 1);
  const big = bigMark(title, e);
  const narrow = fonts.display.startsWith('BebasNeue') ? 0.62 : fonts.display.startsWith('Monoton') ? 1.15 : 0.82; // width of one character, per point
  const bigSize = Math.min(140, 250 / Math.max(1, [...big].length * narrow));
  const photo = (size: number, shape: 'circle' | 'square' = 'circle', ring = pal.accent) => <View style={{ width: s(size), height: s(size), borderRadius: shape === 'circle' ? s(size / 2) : s(4), overflow: 'hidden', backgroundColor: pal.bg2, borderWidth: s(3), borderColor: ring, alignItems: 'center', justifyContent: 'center' }}>
    {e.coverUrl ? <Image source={{ uri: e.coverUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Text style={{ fontSize: s(size * 0.45) }}>{e.emoji ?? '🎉'}</Text>}
  </View>;

  const abs = { position: 'absolute' as const, left: 0, right: 0 };
  let body: React.ReactNode;

  switch (tpl.layout) {
    case 'arch': body = <>
      <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        <Path d={`M45 ${H - 120} L45 150 A105 105 0 0 1 255 150 L255 ${H - 120} Z`} fill={pal.bg2} />
        <Path d={`M37 ${H - 112} L37 150 A113 113 0 0 1 263 150 L263 ${H - 112}`} fill="none" stroke={pal.accent} strokeWidth={1.5} />
      </Svg>
      <View style={{ ...abs, top: s(78), paddingHorizontal: s(62), alignItems: 'center', gap: s(8) }}>
        {kicker(pal.ink2)}{titleT(pal.ink2, 34, 4)}{script(pal.ink2, 17)}
      </View>
      <View style={{ ...abs, bottom: s(22), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>{details()}{rsvp()}</View>
    </>; break;

    case 'bignum': body = <>
      <View style={{ ...abs, top: s(18), alignItems: 'center' }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: s(bigSize), lineHeight: s(bigSize * 1.08), color: pal.accent, opacity: 0.95 }}>{big}</Text>
      </View>
      <View style={{ ...abs, top: s(28 + bigSize * 1.08), paddingHorizontal: s(26), alignItems: 'center', gap: s(6) }}>
        {kicker()}{titleT(pal.ink, 28, 2)}{script(pal.accent2, 17)}
      </View>
      <View style={{ ...abs, bottom: s(22), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>{details(pal.ink, pal.accent2)}{rsvp()}</View>
    </>; break;

    case 'frame': body = <>
      <View style={{ position: 'absolute', top: s(14), left: s(14), right: s(14), bottom: s(14), borderWidth: s(1.5), borderColor: pal.accent }} />
      <View style={{ position: 'absolute', top: s(20), left: s(20), right: s(20), bottom: s(20), borderWidth: Math.max(1, s(0.6)), borderColor: pal.accent }} />
      <View style={{ position: 'absolute', top: s(40), bottom: s(32), left: s(34), right: s(34), alignItems: 'center', justifyContent: 'center', gap: s(26) }}>
        <View style={{ alignItems: 'center', gap: s(10) }}>{kicker(pal.accent)}{titleT(pal.ink, 36, 4)}{script(pal.accent2, 19)}</View>
        <View style={{ alignItems: 'center', gap: s(8) }}>{details(pal.ink, pal.accent)}{rsvp()}</View>
      </View>
    </>; break;

    case 'confetti': body = <>
      <View style={{ position: 'absolute', top: s(58), left: s(22), right: s(22), alignItems: 'center', gap: s(8) }}>
        {kicker(pal.ink)}{titleT(pal.ink, 42, 3)}{script(pal.accent, 20)}
      </View>
      <View style={{ position: 'absolute', bottom: s(22), left: s(26), right: s(26), backgroundColor: pal.bg2, borderRadius: s(14), paddingVertical: s(12), paddingHorizontal: s(10), alignItems: 'center', gap: s(6) }}>
        {details(pal.ink2, pal.accent)}{rsvp(pal.ink2)}
      </View>
    </>; break;

    case 'photo': body = <>
      <View style={{ ...abs, top: s(30), alignItems: 'center' }}>{photo(130, 'circle', pal.accent)}</View>
      <View style={{ ...abs, top: s(178), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>
        {kicker(pal.ink)}{titleT(pal.ink, 32, 2)}{script(pal.accent, 17)}
      </View>
      <View style={{ ...abs, bottom: s(20), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>{details(pal.ink, pal.accent)}{rsvp()}</View>
    </>; break;

    case 'ticket': body = <>
      <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        <Rect x={22} y={40} width={256} height={340} rx={16} fill={pal.bg2} />
        <Circle cx={22} cy={282} r={13} fill={pal.bg} /><Circle cx={278} cy={282} r={13} fill={pal.bg} />
        <Path d="M40 282 H260" stroke={pal.ink2} strokeWidth={1.5} strokeDasharray="5 5" opacity={0.6} />
        <Rect x={34} y={52} width={232} height={318} rx={10} fill="none" stroke={pal.ink2} strokeWidth={0.8} opacity={0.35} />
      </Svg>
      <View style={{ position: 'absolute', top: s(62), left: s(40), right: s(40), height: s(200), alignItems: 'center', justifyContent: 'center', gap: s(8) }}>
        {T({ fontSize: s(10), letterSpacing: s(3), color: pal.accent }, '★ ADMIT ALL ★', 1)}
        {titleT(pal.ink2, 34, 3)}{script(pal.accent, 16)}
      </View>
      <View style={{ position: 'absolute', top: s(296), left: s(40), right: s(40), alignItems: 'center', gap: s(3) }}>
        {T({ fontSize: s(10.5), letterSpacing: s(1.2), color: pal.ink2 }, date.toUpperCase(), 1)}
        {T({ fontSize: s(10), color: pal.ink2, opacity: 0.9 }, `${time} · ${venue}`, 2)}
      </View>
      <View style={{ ...abs, bottom: s(14), alignItems: 'center' }}>{rsvp()}</View>
    </>; break;

    case 'sunburst': body = <>
      <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        {tpl.deco === 'rainbow'
          ? [pal.accent, pal.accent2, pal.bg2, pal.accent].map((col, i) => <Path key={i} d={arc(150, 176, 112 - i * 20)} fill="none" stroke={col} strokeWidth={16} strokeLinecap="round" />)
          : rays(150, 210, 24).map((pts, i) => <Path key={i} d={pts} fill={i % 2 ? pal.bg2 : pal.accent} opacity={i % 2 ? 0.9 : 0.35} />)}
        {tpl.deco !== 'rainbow' ? <Circle cx={150} cy={210} r={58} fill={pal.bg} /> : null}
      </Svg>
      <View style={{ ...abs, top: s(26), paddingHorizontal: s(28), alignItems: 'center', gap: s(6) }}>{kicker(pal.ink)}</View>
      {tpl.deco === 'rainbow'
        ? <View style={{ ...abs, top: s(186), paddingHorizontal: s(28), alignItems: 'center' }}>{titleT(pal.ink, 32, 2)}</View>
        : <View style={{ position: 'absolute', top: s(160), left: s(40), right: s(40), height: s(100), alignItems: 'center', justifyContent: 'center' }}>{titleT(pal.ink, 30, 3)}</View>}
      <View style={{ position: 'absolute', bottom: s(14), left: s(18), right: s(18), paddingVertical: s(8), borderRadius: s(14), backgroundColor: tpl.deco === 'rainbow' ? 'transparent' : pal.bg, alignItems: 'center', gap: s(5) }}>{script(pal.accent, 17)}{details(pal.ink, pal.accent)}{rsvp()}</View>
    </>; break;

    case 'wave': body = <>
      <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        <Path d={`M0 0 H${W} V205 C 240 245, 190 175, 140 210 C 95 240, 45 190, 0 222 Z`} fill={pal.bg2} />
        <Path d="M0 236 C 45 204, 95 254, 140 224 C 190 189, 240 259, 300 219" fill="none" stroke={pal.accent} strokeWidth={2} />
      </Svg>
      <View style={{ ...abs, top: s(34), paddingHorizontal: s(28), alignItems: 'center', gap: s(8) }}>{kicker(pal.ink2)}{titleT(pal.ink2, 36, 3)}</View>
      <View style={{ ...abs, bottom: s(20), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>{script(pal.accent, 19)}{details(pal.ink, pal.accent)}{rsvp()}</View>
    </>; break;

    case 'polaroid': body = <>
      <View style={{ position: 'absolute', top: s(30), left: s(58), width: s(184), backgroundColor: pal.bg2, padding: s(10), paddingBottom: s(34), transform: [{ rotate: '-4deg' }], shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: s(8), shadowOffset: { width: 0, height: s(3) }, elevation: 4 }}>
        <View style={{ width: s(164), height: s(150), backgroundColor: pal.bg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {e.coverUrl ? <Image source={{ uri: e.coverUrl }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Text style={{ fontSize: s(64) }}>{e.emoji ?? '🎉'}</Text>}
        </View>
        <Text numberOfLines={1} style={{ position: 'absolute', bottom: s(6), left: s(10), right: s(10), textAlign: 'center', fontFamily: 'Caveat_700Bold', fontSize: s(18), color: pal.ink2 }}>{SHORT[e.type] ?? SHORT.other}</Text>
      </View>
      <View style={{ position: 'absolute', top: s(22), left: s(122), width: s(56), height: s(16), backgroundColor: pal.accent, opacity: 0.55, transform: [{ rotate: '6deg' }] }} />
      <View style={{ ...abs, top: s(242), paddingHorizontal: s(24), alignItems: 'center', gap: s(4) }}>{kicker()}{titleT(pal.ink, 32, 2)}</View>
      <View style={{ ...abs, bottom: s(18), paddingHorizontal: s(24), alignItems: 'center', gap: s(5) }}>{details(pal.ink, pal.accent)}{rsvp()}</View>
    </>; break;

    case 'marquee': default: body = <>
      <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        <Rect x={26} y={56} width={248} height={190} rx={18} fill={pal.bg2} stroke={pal.accent} strokeWidth={3} />
        {bulbs(26, 56, 248, 190, 13).map(([x, y], i) => <G key={i}><Circle cx={x} cy={y} r={5.5} fill={pal.accent} opacity={0.35} /><Circle cx={x} cy={y} r={3} fill={i % 3 ? '#FFF6D8' : pal.accent2} /></G>)}
      </Svg>
      <View style={{ ...abs, top: s(26), alignItems: 'center' }}>{kicker(pal.accent)}</View>
      <View style={{ position: 'absolute', top: s(76), left: s(46), right: s(46), height: s(150), alignItems: 'center', justifyContent: 'center', gap: s(6) }}>
        {titleT(pal.ink2, 36, 3)}{T({ f: 'script', fontSize: s(16), color: pal.accent2 }, 'starring you', 1)}
      </View>
      <View style={{ ...abs, bottom: s(24), paddingHorizontal: s(24), alignItems: 'center', gap: s(6) }}>{details(pal.ink, pal.accent)}{rsvp()}</View>
    </>;
  }

  return <View ref={ref} collapsable={false} accessibilityLabel={`Invite: ${title}, ${date} at ${time}, ${venue}. Design ${tpl.name}.`}
    style={{ width, height: width * H / W, backgroundColor: pal.bg, overflow: 'hidden', borderRadius: s(14) }}>
    <Deco kind={tpl.deco} pal={pal} width={width} rnd={rnd} layout={tpl.layout} />
    {body}
  </View>;
});

/* ---------- decoration ---------- */

function Deco({ kind, pal, width, rnd, layout }: { kind: string; pal: InviteTemplate['pal']; width: number; rnd: () => number; layout: string }) {
  const u = width / W;
  if (kind === 'none' || (kind === 'rainbow' && layout === 'sunburst') || (kind === 'rays' && layout === 'sunburst')) return null;
  const emoji = { palms: ['🌴', '🌺'], shells: ['🐚', '⭐'], butterflies: ['🦋', '💖'] }[kind as 'palms'];
  if (emoji) {
    const spots: [number, number, number][] = [[8, 6, -12], [W - 46, 10, 10], [6, H - 52, 8], [W - 44, H - 50, -10]];
    return <>{spots.map(([x, y, r], i) => <Text key={i} style={{ position: 'absolute', left: x * u, top: y * u, fontSize: 30 * u, transform: [{ rotate: `${r}deg` }], opacity: 0.9 }}>{emoji[i % emoji.length]}</Text>)}</>;
  }
  const cols = [pal.accent, pal.accent2, pal.bg2];
  const pick = () => cols[Math.floor(rnd() * cols.length)];
  const edge = (): [number, number] => { const top = rnd() < 0.55; return [rnd() * W, top ? rnd() * 70 : H - rnd() * 60]; };
  let g: React.ReactNode = null;
  switch (kind) {
    case 'leaves': g = <>{sprig(6, 70, -40, 90, pal.accent2)}{sprig(W - 6, H - 70, 140, 90, pal.accent2)}{sprig(30, 20, -10, 60, pal.accent)}</>; break;
    case 'florals': g = <>{[[30, 34, 1], [W - 34, 40, 0.8], [26, H - 36, 0.8], [W - 30, H - 30, 1]].map(([x, y, k], i) => flower(x, y, 12 * k, i % 2 ? pal.accent : pal.accent2, pal.bg2, i))}</>; break;
    case 'sun': g = <G opacity={0.9}><Circle cx={W - 46} cy={46} r={20} fill={pal.accent} />{Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <Path key={i} d={`M${W - 46 + Math.cos(a) * 26} ${46 + Math.sin(a) * 26} L${W - 46 + Math.cos(a) * 34} ${46 + Math.sin(a) * 34}`} stroke={pal.accent} strokeWidth={2.5} strokeLinecap="round" />; })}</G>; break;
    case 'dots': g = <>{Array.from({ length: 20 }, (_, i) => <Circle key={i} cx={(i % 5) * 10 + 10} cy={Math.floor(i / 5) * 10 + 10} r={1.7} fill={pal.accent} opacity={0.45} />)}{Array.from({ length: 20 }, (_, i) => <Circle key={'b' + i} cx={W - ((i % 5) * 10 + 10)} cy={H - (Math.floor(i / 5) * 10 + 10)} r={1.7} fill={pal.accent} opacity={0.45} />)}</>; break;
    case 'terrazzo': g = <>{Array.from({ length: 34 }, (_, i) => { const [x, y] = [rnd() * W, rnd() * H]; return <G key={i} rotation={rnd() * 180} origin={`${x}, ${y}`}><Ellipse cx={x} cy={y} rx={3 + rnd() * 7} ry={2 + rnd() * 4} fill={pick()} opacity={0.55} /></G>; })}</>; break;
    case 'confetti': g = <>{Array.from({ length: 46 }, (_, i) => { const [x, y] = edge(); return rnd() < 0.5 ? <G key={i} rotation={rnd() * 180} origin={`${x}, ${y}`}><Rect x={x} y={y} width={4 + rnd() * 5} height={8 + rnd() * 6} rx={1.5} fill={pick()} /></G> : <Circle key={i} cx={x} cy={y} r={2 + rnd() * 3} fill={pick()} />; })}</>; break;
    case 'petals': g = <>{Array.from({ length: 30 }, (_, i) => { const [x, y] = edge(); return <G key={i} rotation={rnd() * 360} origin={`${x}, ${y}`}><Ellipse cx={x} cy={y} rx={7} ry={3.5} fill={i % 3 ? pal.accent : pal.accent2} opacity={0.8} /></G>; })}</>; break;
    case 'stars': g = <>{Array.from({ length: 14 }, (_, i) => { const [x, y] = edge(); return <Path key={i} d={star(x, y, 5 + rnd() * 7, 5)} fill={i % 2 ? pal.accent : pal.accent2} opacity={0.85} />; })}</>; break;
    case 'sparkles': g = <>{Array.from({ length: 16 }, (_, i) => { const [x, y] = edge(); return <Path key={i} d={star(x, y, 4 + rnd() * 8, 4, 0.28)} fill={i % 2 ? pal.accent : pal.accent2} opacity={0.9} />; })}</>; break;
    case 'rays': g = <G opacity={0.18}>{rays(150, 0, 18).map((d, i) => i % 2 ? null : <Path key={i} d={d} fill={pal.accent} />)}</G>; break;
    case 'rainbow': g = <>{[pal.accent, pal.accent2, pal.bg2].map((col, i) => <Path key={i} d={arc(W - 10, H + 8, 70 - i * 14)} fill="none" stroke={col} strokeWidth={10} />)}</>; break;
    case 'waves': g = <>{[0, 1, 2].map(i => <Path key={i} d={`M0 ${H - 34 + i * 10} C 50 ${H - 48 + i * 10}, 100 ${H - 20 + i * 10}, 150 ${H - 34 + i * 10} S 250 ${H - 20 + i * 10}, 300 ${H - 34 + i * 10}`} fill="none" stroke={i === 1 ? pal.accent2 : pal.accent} strokeWidth={2} opacity={0.7} />)}</>; break;
    case 'film': g = <>{[0, W - 16].map(x => <G key={x}><Rect x={x} y={0} width={16} height={H} fill="#000" opacity={0.85} />{Array.from({ length: 21 }, (_, i) => <Rect key={i} x={x + 4} y={i * 20 + 6} width={8} height={10} rx={2} fill={pal.bg} opacity={0.9} />)}</G>)}</>; break;
    case 'chrome': g = <>
      <Defs><LinearGradient id="ch" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} /><Stop offset="0.5" stopColor={pal.accent2} stopOpacity={0.75} /><Stop offset="1" stopColor={pal.accent} stopOpacity={0.8} /></LinearGradient></Defs>
      <Ellipse cx={34} cy={40} rx={46} ry={30} fill="url(#ch)" /><Ellipse cx={W - 24} cy={H - 60} rx={52} ry={34} fill="url(#ch)" /><Circle cx={W - 40} cy={70} r={12} fill="url(#ch)" />
    </>; break;
    case 'checker': g = <>{[0, H - 16].map(y => Array.from({ length: 19 }, (_, i) => <Rect key={y + '-' + i} x={i * 16} y={y + (i % 2 ? 8 : 0)} width={16} height={8} fill={pal.accent} />))}</>; break;
    case 'mandala': g = <>{mandala(W / 2, 0, 46, pal.accent, 0.55)}{mandala(0, H, 54, pal.accent, 0.4)}{mandala(W, H, 54, pal.accent, 0.4)}</>; break;
    case 'toran': g = <>
      <Path d={`M0 10 Q ${W / 2} 40 ${W} 10`} stroke={pal.accent2} strokeWidth={2} fill="none" />
      {Array.from({ length: 11 }, (_, i) => { const x = 14 + i * 27.2; const t = x / W; const y = 10 + 4 * t * (1 - t) * 30; return <G key={i}><Path d={`M${x} ${y} L${x} ${y + 12 + (i % 2) * 8}`} stroke={pal.accent2} strokeWidth={1} /><Circle cx={x} cy={y + 18 + (i % 2) * 8} r={6} fill={i % 2 ? pal.accent : '#F2A007'} /><G rotation={i % 2 ? 30 : -30} origin={`${x}, ${y + 6}`}><Ellipse cx={x} cy={y + 6} rx={5} ry={2.2} fill="#2E7D32" /></G></G>; })}
    </>; break;
  }
  return <Svg width={width} height={width * H / W} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }} pointerEvents="none">{g}</Svg>;
}

/* ---------- geometry helpers ---------- */

function seeded(id: string) {
  let a = [...id].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function star(cx: number, cy: number, r: number, points: number, inner = 0.45) {
  let d = '';
  for (let i = 0; i < points * 2; i++) { const rr = i % 2 ? r * inner : r; const a = (i * Math.PI) / points - Math.PI / 2; d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `; }
  return d + 'Z';
}
function arc(cx: number, cy: number, r: number) { return `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`; }
function rays(cx: number, cy: number, n: number) {
  const R = 520;
  return Array.from({ length: n }, (_, i) => { const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2; return `M${cx} ${cy} L${cx + Math.cos(a1) * R} ${cy + Math.sin(a1) * R} L${cx + Math.cos(a2) * R} ${cy + Math.sin(a2) * R} Z`; });
}
function bulbs(x: number, y: number, w: number, h: number, step: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= w; i += step) out.push([x + i, y], [x + i, y + h]);
  for (let j = step; j < h; j += step) out.push([x, y + j], [x + w, y + j]);
  return out;
}
function sprig(x: number, y: number, angle: number, len: number, color: string) {
  return <G key={`${x}-${y}`} rotation={angle} origin={`${x}, ${y}`}>
    <Path d={`M${x} ${y} Q ${x + len / 2} ${y - 8} ${x + len} ${y}`} stroke={color} strokeWidth={1.6} fill="none" />
    {Array.from({ length: 6 }, (_, i) => { const lx = x + 12 + i * (len - 18) / 6; const side = i % 2 ? 1 : -1; return <G key={i} rotation={side * 35} origin={`${lx}, ${y - 4}`}><Ellipse cx={lx + 4} cy={y - 4 + side * 6} rx={9} ry={3.6} fill={color} opacity={0.85} /></G>; })}
  </G>;
}
function flower(x: number, y: number, r: number, petal: string, center: string, key: number) {
  return <G key={key}>{Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <Circle key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={r * 0.75} fill={petal} opacity={0.85} />; })}<Circle cx={x} cy={y} r={r * 0.5} fill={center} /></G>;
}
function mandala(cx: number, cy: number, r: number, color: string, opacity: number) {
  return <G key={`${cx}-${cy}`} opacity={opacity}>
    {[1, 0.7, 0.42].map((k, ring) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 360; return <G key={ring + '-' + i} rotation={a} origin={`${cx}, ${cy}`}><Ellipse cx={cx} cy={cy - r * k} rx={r * 0.09 * (1 + ring * 0.3)} ry={r * 0.2 * k} fill="none" stroke={color} strokeWidth={1.2} /></G>; }))}
    <Circle cx={cx} cy={cy} r={r * 0.22} fill="none" stroke={color} strokeWidth={1.2} />
  </G>;
}

/** The big mark for the 'bignum' layout: an age from the title, wedding initials, or the first letter. */
function bigMark(title: string, e: InviteEvent) {
  const n = /\b(\d{1,3})(?:st|nd|rd|th)?\b/i.exec(title);
  if (n) return n[1];
  const amp = /^\s*([A-Za-z])[^&]*&\s*([A-Za-z])/.exec(title);
  if (amp) return `${amp[1].toUpperCase()}&${amp[2].toUpperCase()}`;
  const ch = title.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(ch) ? ch : e.emoji ?? '✦';
}
