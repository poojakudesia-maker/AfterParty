import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, Share, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { saveOrShare } from '@/lib/save';
import { useLoad } from '@/lib/use-load';
import type { Album, EventFull, Photo, Reel } from '@/lib/types';
import { Banner, Button, Chip, Chips, Empty, ErrorState, Field, H3, Header, Loading, Row, Screen, Small } from '@/components/ui';

/**
 * Reel builder: layout, track, hashtags and photos, with a live 9:16 preview.
 * Saved as a recipe on the server. Sharing sends the caption and photos; an MP4 export needs a render server (see README).
 */
export default function ReelScreen() {
  const { id, reel: reelId } = useLocalSearchParams<{ id: string; reel?: string }>();
  const { catalog, toast, handleError, openPaywall, c } = useApp();
  const ev = useLoad(() => api<EventFull>('/events/' + id), [id], { refocus: false });
  const album = useLoad(() => api<Album>(`/events/${id}/photos`), [id], { refocus: false });
  const saved = useLoad(() => (reelId ? api<{ data: Reel[] }>(`/events/${id}/reels`).then(r => r.data.find(x => String(x.id) === reelId) ?? null) : Promise.resolve(null)), [reelId], { refocus: false });
  const [layout, setLayout] = useState('grid'); const [track, setTrack] = useState('m1');
  const [tags, setTags] = useState<string[]>([]); const [own, setOwn] = useState('');
  const [picked, setPicked] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);

  const photos = useMemo(() => (album.data?.data ?? []).filter(p => p.kind === 'photo'), [album.data]);
  useEffect(() => { if (photos.length && picked === null) setPicked(photos.slice(0, 12).map(p => p.id)); }, [photos, picked]);
  useEffect(() => { if (ev.data && !tags.length) setTags((catalog?.hashtags[ev.data.type] ?? []).slice(0, 3)); }, [ev.data, catalog]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (saved.data) { setLayout(saved.data.layout); setTrack(saved.data.track.id); setTags(saved.data.hashtags); setPicked(saved.data.photos.map(p => p.id)); } }, [saved.data]);

  if (!ev.data || !album.data) return <><Header title="Make a reel" />{ev.error || album.error ? <ErrorState error={ev.error ?? album.error} onRetry={() => { ev.reload(); album.reload(); }} /> : <Loading />}</>;
  const e = ev.data;
  if (album.data.reveal.locked && e.role !== 'host') return <><Header title="Make a reel" /><Screen><Empty emoji="🔒" title="Reels open after the reveal" /></Screen></>;
  if (!photos.length) return <><Header title="Make a reel" /><Screen><Empty emoji="📭" title="No photos to use yet" text="Add photos to the album first." /></Screen></>;

  const chosen = (picked ?? []).map(pid => photos.find(p => p.id === pid)).filter(Boolean) as Photo[];
  const caption = `${e.name} ✨\n${tags.join(' ')}`;
  const watermark = !e.paid;

  async function saveAndShare() {
    if (!chosen.length) { toast('Pick at least one photo'); return; }
    setBusy(true);
    try {
      await api(`/events/${e.id}/reels`, { body: { layout, track, hashtags: tags, photo_ids: chosen.map(p => p.id) } });
      await Clipboard.setStringAsync(caption);
      toast('Reel saved. Caption copied for Instagram.', { type: 'success' });
      await Share.share({ message: caption + '\n\nMade with AfterParty' });
    } catch (x) { handleError(x, { eventId: e.id }); } finally { setBusy(false); }
  }

  return <>
    <Header title="Make a reel" sub={e.name} />
    <Screen footer={<Row>
      <Button kind="secondary" title="⬇️ Photos" onPress={async () => { try { for (const p of chosen.slice(0, 10)) await saveOrShare(p.url); } catch (x) { handleError(x); } }} style={{ width: 120 }} />
      <Button title="Save & share" loading={busy} onPress={saveAndShare} style={{ flex: 1 }} />
    </Row>}>
      <ReelPreview photos={chosen} layout={layout} watermark={watermark} title={e.name} tags={tags} />
      {watermark ? <Banner action={<Button small title="Remove" onPress={() => openPaywall({ reason: 'watermark', eventId: e.id, onSuccess: ev.reload })} />}>Free reels carry an AfterParty watermark.</Banner> : null}
      {chosen.length < 5 ? <Banner tone="warn">Reels look best with 5 or more photos. You've picked {chosen.length}.</Banner> : null}
      <H3>Layout</H3>
      <Chips>{(catalog?.layouts ?? []).map(l => <Chip key={l.id} label={l.name} selected={layout === l.id} onPress={() => setLayout(l.id)} />)}</Chips>
      <H3>Track</H3>
      <Chips>{(catalog?.tracks ?? []).map(t => <Chip key={t.id} label={'🎵 ' + t.title} selected={track === t.id} onPress={() => setTrack(t.id)} />)}</Chips>
      <H3>Hashtags</H3>
      <Chips>{[...new Set([...(catalog?.hashtags[e.type] ?? []), ...tags])].map(h => <Chip key={h} label={h} selected={tags.includes(h)} onPress={() => setTags(t => (t.includes(h) ? t.filter(x => x !== h) : [...t, h]))} />)}</Chips>
      <Row><Field value={own} onChangeText={setOwn} placeholder="#YourOwnTag" style={{ flex: 1 }} autoCapitalize="none" />
        <Button small title="Add" onPress={() => { const t = '#' + own.replace(/[^\p{L}\p{N}_]/gu, ''); if (t.length > 1 && !tags.includes(t)) setTags([...tags, t]); setOwn(''); }} /></Row>
      <H3>Photos <Small faint>{chosen.length} picked</Small></H3>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {photos.map(p => { const i = (picked ?? []).indexOf(p.id); return <Pressable key={p.id} accessibilityRole="checkbox" accessibilityState={{ checked: i > -1 }} accessibilityLabel={'Photo by ' + p.by.name}
          onPress={() => setPicked(s => (i > -1 ? (s ?? []).filter(x => x !== p.id) : [...(s ?? []), p.id].slice(0, 60)))}
          style={{ width: 72, height: 72, borderRadius: 8, overflow: 'hidden', borderWidth: 3, borderColor: i > -1 ? c.brand : 'transparent' }}>
          <Image source={{ uri: p.thumb_url }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          {i > -1 ? <Text style={{ position: 'absolute', right: 4, top: 2, color: '#fff', fontWeight: '900', textShadowColor: '#000', textShadowRadius: 3 }}>{i + 1}</Text> : null}
        </Pressable>; })}
      </View>
      <Small faint>Video export (MP4) needs a render server and isn't in this version. Save & share copies your caption and opens the share sheet.</Small>
    </Screen>
  </>;
}

/** 9:16 animated slideshow. Each layout frames the photo differently. */
function ReelPreview({ photos, layout, watermark, title, tags }: { photos: Photo[]; layout: string; watermark: boolean; title: string; tags: string[] }) {
  const [i, setI] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (photos.length < 2) return;
    const t = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => { setI(x => (x + 1) % photos.length); Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start(); });
    }, 1600);
    return () => clearInterval(t);
  }, [photos.length, fade]);
  const p = photos[i % Math.max(1, photos.length)];
  const W = 200, H = W * 16 / 9;
  return <View accessibilityLabel={`Reel preview, ${photos.length} photos, ${layout} layout`} style={{ alignSelf: 'center', width: W, height: H, borderRadius: 18, overflow: 'hidden', backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' }}>
    {p ? <Animated.View style={{ opacity: fade, alignItems: 'center', justifyContent: 'center',
      ...(layout === 'polaroid' ? { backgroundColor: '#fff', padding: 8, paddingBottom: 28, transform: [{ rotate: '-3deg' }] } : layout === 'film' ? { borderTopWidth: 10, borderBottomWidth: 10, borderColor: '#000' } : {}) }}>
      <Image source={{ uri: p.thumb_url }} style={layout === 'story' || layout === 'grid' ? { width: W, height: H } : { width: W - 40, height: W - 40 }} contentFit="cover" />
    </Animated.View> : null}
    <View style={{ position: 'absolute', bottom: 12, left: 10, right: 10 }}>
      <Text style={{ color: '#fff', fontWeight: '900', textShadowColor: '#000', textShadowRadius: 4 }} numberOfLines={1}>{title}</Text>
      <Text style={{ color: '#fff', fontSize: 10, textShadowColor: '#000', textShadowRadius: 4 }} numberOfLines={1}>{tags.join(' ')}</Text>
    </View>
    {watermark ? <Text style={{ position: 'absolute', top: 10, right: 10, color: 'rgba(255,255,255,0.85)', fontWeight: '900', fontSize: 11 }}>afterparty</Text> : null}
  </View>;
}
