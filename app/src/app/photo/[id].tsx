import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, Text, View } from 'react-native';
import { useFrame } from '@/lib/frame';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDateTime } from '@/lib/format';
import { saveOrShare } from '@/lib/save';
import { useLoad } from '@/lib/use-load';
import type { Photo } from '@/lib/types';
import { Button, Empty, IconButton, Loading, Row, Sheet, Small, T } from '@/components/ui';

const REACTIONS = ['😍', '🔥', '😂', '🥹', '💃'];

/** Full-screen viewer: swipe or arrows to browse, double-tap to favourite, long-press (or •••) for actions. */
export default function PhotoViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(); const ins = useSafeAreaInsets(); const { width, height } = useFrame();
  const { catalog, toast, handleError } = useApp();
  const ph = useLoad(() => api<Photo>('/photos/' + id), [id], { refocus: false });
  const [p, setP] = useState<Photo | null>(null);
  const [menu, setMenu] = useState<null | 'actions' | 'report'>(null);
  const [broken, setBroken] = useState(false);
  const heart = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);
  const pRef = useRef<Photo | null>(null); pRef.current = p;
  useEffect(() => { setP(ph.data); setBroken(false); }, [ph.data]);

  const go = (to?: number | null) => { if (to) router.setParams({ id: String(to) }); };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dy) < 40,
    onPanResponderRelease: (_, g) => { if (g.dx < -60) go(pRef.current?.next_id); else if (g.dx > 60) go(pRef.current?.prev_id); },
  })).current;

  if (!p) return <View style={{ flex: 1, backgroundColor: '#000', paddingTop: ins.top }}>
    <IconButton label="Close" icon="✕" onPress={() => router.back()} style={{ margin: 8 }} />
    {ph.error ? <Empty emoji="🙈" title="This photo is private or was removed" text={(ph.error as any)?.message} /> : <Loading />}
  </View>;

  async function fav(on?: boolean) {
    try { const r = await api<{ favourite: boolean; fav_count: number }>(`/photos/${p!.id}/favourite`, { body: on === undefined ? {} : { on } }); setP({ ...p!, favourite: r.favourite, fav_count: r.fav_count }); }
    catch (x) { handleError(x); }
  }
  function tap() {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      heart.setValue(0);
      Animated.sequence([Animated.spring(heart, { toValue: 1, useNativeDriver: true }), Animated.timing(heart, { toValue: 0, duration: 300, delay: 300, useNativeDriver: true })]).start();
      if (!p!.favourite) fav(true);
    }
    lastTap.current = now;
  }
  async function react(emoji: string) {
    try { const r = await api<{ reactions: Record<string, number>; my_reaction: string | null }>(`/photos/${p!.id}/react`, { body: { emoji: p!.my_reaction === emoji ? null : emoji } }); setP({ ...p!, ...r }); }
    catch (x) { handleError(x); }
  }
  async function download(quality: 'web' | 'original') {
    setMenu(null);
    try { const r = await api<{ url: string }>(`/photos/${p!.id}/download`, { query: { quality } }); await saveOrShare(r.url); toast(quality === 'original' ? 'Original saved' : 'Saved a compressed copy', { type: 'success' }); }
    catch (x) { handleError(x, { eventId: p!.event_id, onSuccess: () => download('original') }); }
  }
  async function setPrivacy(privacy: 'everyone' | 'only_me') {
    setMenu(null);
    try { setP({ ...p!, ...(await api<Photo>(`/photos/${p!.id}`, { method: 'PATCH', body: { privacy } })) }); toast(privacy === 'only_me' ? 'Only you can see this now' : 'Everyone at the event can see this', { type: 'success' }); }
    catch (x) { handleError(x); }
  }
  async function remove() {
    setMenu(null);
    try { await api(`/photos/${p!.id}`, { method: 'DELETE' }); toast('Photo deleted'); p!.next_id ? go(p!.next_id) : p!.prev_id ? go(p!.prev_id) : router.back(); }
    catch (x) { handleError(x); }
  }
  async function report(reason: string) {
    setMenu(null);
    try { await api(`/photos/${p!.id}/report`, { body: { reason } }); toast('Thanks. The host will review it.', { type: 'success' }); }
    catch (x) { handleError(x); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} {...pan.panHandlers}>
      <Row style={{ paddingTop: ins.top + 4, paddingHorizontal: 8, justifyContent: 'space-between' }}>
        <IconButton label="Close" icon="✕" onPress={() => router.back()} style={{ backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <View style={{ flex: 1, paddingHorizontal: 8 }}><Text style={{ color: '#fff', fontWeight: '700' }} numberOfLines={1}>{p.by.name}</Text><Text style={{ color: '#ccc', fontSize: 12 }}>{fmtDateTime(p.created_at)}{p.privacy === 'only_me' ? ' · 🔒 Only you' : ''}</Text></View>
        <IconButton label="More actions" icon="•••" onPress={() => setMenu('actions')} style={{ backgroundColor: 'rgba(255,255,255,0.12)' }} />
      </Row>
      <Pressable accessibilityLabel={'Photo by ' + p.by.name + '. Double-tap to favourite.'} onPress={tap} onLongPress={() => setMenu('actions')} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {broken ? <View style={{ alignItems: 'center', gap: 10 }}><Text style={{ color: '#fff' }}>This photo didn't load.</Text><Button small title="Retry" onPress={() => { setBroken(false); ph.reload(); }} /></View>
          : p.kind === 'video' ? <Text style={{ color: '#fff' }}>🎥 Video · tap ••• to save it and watch</Text>
          : <Image source={{ uri: p.url }} placeholder={{ uri: p.thumb_url }} style={{ width, height: height * 0.7 }} contentFit="contain" transition={150} onError={() => setBroken(true)} />}
        <Animated.Text style={{ position: 'absolute', fontSize: 96, opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] }) }] }}>❤️</Animated.Text>
      </Pressable>
      <View style={{ paddingHorizontal: 12, paddingBottom: ins.bottom + 12, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton label="Previous photo" icon="‹" onPress={() => go(p.prev_id)} style={{ opacity: p.prev_id ? 1 : 0.3 }} />
          <Row gap={2}>{REACTIONS.map(r => <Pressable key={r} accessibilityRole="button" accessibilityLabel={'React ' + r} accessibilityState={{ selected: p.my_reaction === r }} onPress={() => react(r)}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: p.my_reaction === r ? 'rgba(255,201,60,0.35)' : 'transparent' }}>
            <Text style={{ fontSize: 22 }}>{r}</Text>{p.reactions?.[r] ? <Text style={{ color: '#fff', fontSize: 10 }}>{p.reactions[r]}</Text> : null}
          </Pressable>)}</Row>
          <IconButton label="Next photo" icon="›" onPress={() => go(p.next_id)} style={{ opacity: p.next_id ? 1 : 0.3 }} />
        </Row>
        <Row>
          <Button title={p.favourite ? '❤️ ' + p.fav_count : '🤍 Favourite'} kind="secondary" onPress={() => fav()} style={{ flex: 1 }} />
          <Button title="⬇️ Save" onPress={() => download('web')} style={{ flex: 1 }} />
        </Row>
      </View>

      <Sheet visible={menu === 'actions'} onClose={() => setMenu(null)} title="Photo">
        <Button kind="secondary" title="⬇️ Save compressed copy (free)" onPress={() => download('web')} />
        <Button kind="secondary" title={'💎 Download original' + (p.event_paid ? '' : ' (pass)')} onPress={() => download('original')} />
        {p.mine ? <Button kind="secondary" title={p.privacy === 'only_me' ? '👀 Show to everyone' : '🔒 Make it only me'} onPress={() => setPrivacy(p.privacy === 'only_me' ? 'everyone' : 'only_me')} /> : null}
        {!p.mine ? <Button kind="secondary" title="🚩 Report" onPress={() => setMenu('report')} /> : null}
        {p.can_delete ? <Button kind="danger" title="🗑️ Delete photo" onPress={remove} /> : null}
      </Sheet>
      <Sheet visible={menu === 'report'} onClose={() => setMenu(null)} title="What's wrong?">
        {(catalog?.report_reasons ?? []).map(r => <Button key={r} kind="secondary" title={r} onPress={() => report(r)} />)}
        <Small muted>Reports go to the host. We'll never tell the person who posted it.</Small>
      </Sheet>
    </View>
  );
}
