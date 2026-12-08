import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { fmtDateTime } from '@/lib/format';
import type { Design, EventFull } from '@/lib/types';
import { radius } from '@/lib/theme';

/** Template looks for "AI" designs. Hue rotates the base colours so four cards from one template still differ. */
const TPL: Record<string, { bg: [number, number]; ink: string; font: 'serif' | 'sans' }> = {
  marigold: { bg: [38, 18], ink: '#2B1400', font: 'serif' },
  neon: { bg: [290, 250], ink: '#FFFFFF', font: 'sans' },
  minimal: { bg: [30, 30], ink: '#1E1A17', font: 'serif' },
  filmy: { bg: [355, 20], ink: '#FFF6DA', font: 'sans' },
  sunset: { bg: [18, 330], ink: '#FFFFFF', font: 'sans' },
  royal: { bg: [45, 260], ink: '#FFF3D0', font: 'serif' },
};

type E = Pick<EventFull, 'starts_at' | 'venue'>;

export function InviteArt({ design, e, title, message, compact }: { design: Design; e: E; title: string; message: string; compact?: boolean }) {
  const h = compact ? 220 : 400;
  if (design.source === 'upload') {
    return <View style={{ gap: 8 }}>
      <View accessibilityLabel="Your uploaded invite design" style={{ height: h, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' }}>
        <Image source={{ uri: design.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
      </View>
      {!compact ? <View style={{ gap: 4 }}><Text style={{ fontWeight: '800', fontSize: 16, color: '#FFF3EA' }}>{title}</Text></View> : null}
    </View>;
  }
  const t = TPL[design.tpl] ?? TPL.sunset;
  const light = design.tpl === 'minimal';
  const a = `hsl(${(t.bg[0] + design.hue) % 360},${light ? 30 : 80}%,${light ? 94 : 55}%)`;
  const b = `hsl(${(t.bg[1] + design.hue) % 360},${light ? 25 : 70}%,${light ? 86 : 30}%)`;
  return (
    <View accessibilityLabel={`Invite design ${design.name}: ${title}`} style={{ height: h, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: a, padding: 20, justifyContent: 'flex-end' }}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: b, opacity: 0.85, transform: [{ skewY: '-14deg' }, { translateY: h * 0.5 }] }]} />
      <Text style={{ position: 'absolute', top: compact ? 14 : 28, alignSelf: 'center', fontSize: compact ? 54 : 88 }}>{design.emoji}</Text>
      <Text numberOfLines={2} style={{ color: light ? t.ink : '#FFFFFF', fontSize: compact ? 20 : 28, fontWeight: '900', fontFamily: t.font === 'serif' ? 'serif' : undefined, textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: light ? 0 : 6 }}>{title}</Text>
      {!compact ? <Text numberOfLines={3} style={{ color: light ? t.ink : '#FFFFFF', opacity: 0.92, marginTop: 6, fontSize: 15 }}>{message}</Text> : null}
      <Text style={{ color: light ? t.ink : '#FFFFFF', opacity: 0.9, marginTop: 6, fontWeight: '700', fontSize: 13 }}>{fmtDateTime(e.starts_at)} · {e.venue ? e.venue.name : 'Venue TBA'}</Text>
    </View>
  );
}
