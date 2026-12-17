import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useApp } from '@/lib/app-state';
import { useFrame } from '@/lib/frame';
import { typeEmoji } from '@/lib/format';
import { radius } from '@/lib/theme';
import type { Cover, Design } from '@/lib/types';
import { InviteCard, type ViewRef } from './invite-card';

type E = { type: string; starts_at: string; venue: { name: string; area: string | null } | null; cover?: Cover | null };

/** Designs saved before the template library existed point at these six old looks. */
const LEGACY: Record<string, string> = { marigold: 'desi-glam-03', neon: 'y2k-07', minimal: 'minimal-01', filmy: 'bollywood-01', sunset: 'beach-02', royal: 'desi-glam-02' };

/** An event's chosen invite: a library design drawn live, or the image the host uploaded. */
export const InviteArt = forwardRef<ViewRef, { design: Design; e: E; title: string; message?: string; compact?: boolean; width?: number }>(function InviteArt({ design, e, title, compact, width }, ref) {
  const { catalog } = useApp(); const frame = useFrame();
  const w = width ?? (compact ? Math.min(220, frame.width - 64) : Math.min(frame.width - 32, 420));
  if (design.source === 'upload') {
    return <View ref={ref} collapsable={false} accessibilityLabel="Your uploaded invite design" style={{ width: w, height: w * 1.4, alignSelf: 'center', borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' }}>
      <Image source={{ uri: design.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
    </View>;
  }
  const id = design.source === 'ai' ? LEGACY[design.tpl] ?? design.tpl : design.tpl;
  const tpl = catalog?.invite_templates.find(t => t.id === id);
  if (!tpl) return <View style={{ width: w, height: w * 1.4, alignSelf: 'center', borderRadius: radius.lg, backgroundColor: '#2A221C', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 40 }}>💌</Text></View>;
  return <View style={{ alignSelf: 'center' }}>
    <InviteCard ref={ref} tpl={tpl} width={w} title={title} e={{ type: e.type, starts_at: e.starts_at, venue: e.venue, coverUrl: e.cover?.image_url ?? null, emoji: e.cover?.emoji ?? typeEmoji[e.type] }} />
  </View>;
});
