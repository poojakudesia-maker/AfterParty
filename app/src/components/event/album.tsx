import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { countdown, fmtDateTime } from '@/lib/format';
import { useLoad, useNow } from '@/lib/use-load';
import type { Album } from '@/lib/types';
import { Banner, Button, Chip, Chips, Empty, ErrorState, Field, H2, Loading, Row, Screen, Sheet, Small, T } from '../ui';
import type { TabProps } from './types';

const FILTERS = [['all', 'All'], ['mine', 'Mine'], ['favourites', 'Favourites']] as const;

export function AlbumTab({ e, reload: reloadEvent }: TabProps) {
  const router = useRouter(); const { c, toast, handleError } = useApp();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<'all' | 'mine' | 'favourites'>('all');
  const album = useLoad(() => api<Album>(`/events/${e.id}/photos`, { query: { filter } }), [filter]);
  const host = e.role === 'host';
  const reveal = album.data?.reveal;
  const locked = !!reveal?.locked && !host;
  const now = useNow(!!reveal?.locked);
  const [sheet, setSheet] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  // Watching the countdown hit zero: reload and play the unlock.
  useEffect(() => {
    if (reveal?.locked && reveal.at && new Date(reveal.at).getTime() <= now) {
      setUnlocking(true); album.reload(); reloadEvent();
      setTimeout(() => setUnlocking(false), 2200);
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  async function setReveal(at: string | null) {
    try {
      await api(`/events/${e.id}/reveal`, { method: 'PUT', body: { at } });
      setSheet(false); album.reload(); reloadEvent();
      if (at === 'now') { setUnlocking(true); setTimeout(() => setUnlocking(false), 2200); }
      toast(at === 'now' ? 'Album revealed ✨' : at ? 'Reveal set' : 'Reveal removed', { type: 'success' });
    } catch (x) { handleError(x); }
  }

  const cols = 3; const gap = 3; const size = Math.floor((Math.min(width, 520) - 32 - gap * (cols - 1)) / cols);
  const photos = album.data?.data ?? [];
  return (
    <Screen footer={<Row>
      <Button title="📸 Add photos" onPress={() => router.push({ pathname: '/event/[id]/upload', params: { id: String(e.id) } })} style={{ flex: 1 }} />
      {host ? <Button kind="secondary" title={reveal?.locked ? '⏰ Reveal' : '🔒 Set reveal'} onPress={() => setSheet(true)} style={{ flex: 1 }} /> : null}
    </Row>}>
      {unlocking ? <Unlock /> : null}
      {reveal?.locked && reveal.at ? <View style={{ borderRadius: 22, padding: 18, backgroundColor: c.surface2, alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 34 }}>🔒</Text>
        <H2 center>{host ? 'Guests see this album at' : 'The album opens in'}</H2>
        <Text accessibilityLiveRegion="polite" style={{ fontSize: 34, fontWeight: '900', color: c.brand, fontVariant: ['tabular-nums'] }}>{countdown(reveal.at, now)}</Text>
        <Small muted>{fmtDateTime(reveal.at)}</Small>
        {!host && reveal.hidden_count ? <Small muted>{reveal.hidden_count} photos from everyone else are waiting.</Small> : null}
        {!host && reveal.changed_at ? <Banner tone="warn">Heads up: the host moved the reveal time.</Banner> : null}
        {host ? <Small faint>You can see everything. Guests see only their own photos until then.</Small> : null}
      </View> : null}

      {!locked ? <Chips>{FILTERS.map(([k, l]) => <Chip key={k} label={l} selected={filter === k} onPress={() => setFilter(k)} />)}</Chips> : <Small muted>Your photos so far</Small>}
      {album.data?.upload_limit ? <Small faint>{album.data.my_upload_count} of {album.data.upload_limit} photos on the Free plan</Small> : null}

      {!album.data ? (album.error ? <ErrorState error={album.error} onRetry={album.reload} /> : <Loading />) :
        !photos.length ? <Empty emoji={filter === 'favourites' ? '💛' : '📸'}
          title={filter === 'favourites' ? 'No favourites yet' : filter === 'mine' || locked ? 'You haven\'t posted yet' : 'Be the first to post'}
          text={filter === 'favourites' ? 'Double-tap a photo to favourite it.' : 'Your photos go straight into the shared album.'} /> :
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
          {photos.map(p => <Pressable key={p.id} accessibilityRole="imagebutton" accessibilityLabel={`Photo by ${p.by.name}${p.privacy === 'only_me' ? ', only you can see it' : ''}`}
            onPress={() => router.push({ pathname: '/photo/[id]', params: { id: String(p.id) } })}
            style={{ width: size, height: size, borderRadius: 6, overflow: 'hidden', backgroundColor: c.surface2 }}>
            <Image source={{ uri: p.thumb_url }} style={{ width: size, height: size }} contentFit="cover" transition={150} recyclingKey={String(p.id)} />
            {p.kind === 'video' ? <Text style={{ position: 'absolute', right: 6, bottom: 4, color: '#fff', fontWeight: '800', fontSize: 12 }}>▶</Text> : null}
            {p.privacy === 'only_me' ? <Text style={{ position: 'absolute', left: 6, top: 4, fontSize: 14 }}>🔒</Text> : null}
            {p.favourite ? <Text style={{ position: 'absolute', right: 6, top: 4, fontSize: 14 }}>❤️</Text> : null}
          </Pressable>)}
        </View>}

      <RevealSheet visible={sheet} onClose={() => setSheet(false)} locked={!!reveal?.locked} onSet={setReveal} eventEnd={e.ends_at ?? new Date(new Date(e.starts_at).getTime() + 5 * 3600e3).toISOString()} />
    </Screen>
  );
}

function RevealSheet({ visible, onClose, locked, onSet, eventEnd }: { visible: boolean; onClose: () => void; locked: boolean; onSet: (at: string | null) => void; eventEnd: string }) {
  const [custom, setCustom] = useState('');
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1); tomorrow.setHours(10, 0, 0, 0);
  const opts: [string, string][] = [
    ['In 30 seconds (demo)', new Date(Date.now() + 30e3).toISOString()],
    ['In 1 hour', new Date(Date.now() + 3600e3).toISOString()],
    ['When the party ends', eventEnd],
    ['Tomorrow 10 AM', tomorrow.toISOString()],
  ];
  return <Sheet visible={visible} onClose={onClose} title={locked ? 'Change the reveal' : 'Lock the album until…'}>
    <T muted>Guests see a countdown and only their own photos until then. You always see everything.</T>
    {locked ? <Banner tone="warn">Guests have seen the current time. If you move it, they'll get a heads-up.</Banner> : null}
    {opts.filter(([, at]) => new Date(at).getTime() > Date.now()).map(([l, at]) => <Button key={l} kind="secondary" title={l} onPress={() => onSet(at)} />)}
    <Field label="Custom (YYYY-MM-DD HH:MM)" value={custom} onChangeText={setCustom} placeholder="2026-12-20 09:00" />
    <Button kind="secondary" title="Set custom time" onPress={() => { const d = new Date(custom.replace(' ', 'T')); if (!isNaN(d.getTime())) onSet(d.toISOString()); }} />
    {locked ? <><Button title="✨ Reveal now" onPress={() => onSet('now')} /><Button kind="ghost" title="Remove the lock" onPress={() => onSet(null)} /></> : null}
  </Sheet>;
}

/** Story-style unlock with falling confetti. Skipped when the OS asks for reduced motion. */
function Unlock() {
  const { c } = useApp();
  const pieces = useRef([...Array(24)].map(() => ({ x: Math.random(), d: 900 + Math.random() * 900, v: new Animated.Value(0), col: ['#FF6B3D', '#FFC93C', '#FF5C93', '#3DDC97', '#6EC8FF'][Math.floor(Math.random() * 5)] }))).current;
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      pieces.forEach(p => (reduce ? p.v.setValue(1) : Animated.timing(p.v, { toValue: 1, duration: p.d, useNativeDriver: true }).start()));
    });
  }, [pieces]);
  return <View pointerEvents="none" accessibilityLabel="The album is open" style={{ height: 120, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 22, backgroundColor: c.brandSoft }}>
    {pieces.map((p, i) => <Animated.View key={i} style={{ position: 'absolute', left: `${p.x * 100}%`, top: 0, width: 8, height: 12, borderRadius: 2, backgroundColor: p.col, transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [-20, 140] }) }, { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }} />)}
    <H2>✨ The album is open</H2>
  </View>;
}
