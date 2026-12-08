import { Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDateTime } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { Recap, Reel } from '@/lib/types';
import { Avatar, Banner, Between, Button, Card, Empty, ErrorState, H2, H3, Loading, Row, Screen, Small, Sticker, T, XS } from '../ui';
import type { TabProps } from './types';

export function RecapTab({ e, reload }: TabProps) {
  const router = useRouter(); const { c, openPaywall } = useApp();
  const { width } = useWindowDimensions();
  const recap = useLoad(() => api<Recap>(`/events/${e.id}/recap`), [e.id]);
  const reels = useLoad(() => api<{ data: Reel[] }>(`/events/${e.id}/reels`).then(r => r.data), [e.id]);
  if (!recap.data) return recap.error ? <ErrorState error={recap.error} onRetry={recap.reload} /> : <Loading />;
  const r = recap.data;
  if (r.locked) return <Screen><Empty emoji="🔒" title="Recap opens after the reveal" text={r.reveal_at ? 'The album unlocks ' + fmtDateTime(r.reveal_at) + '. Reels and stats open then too.' : ''} /></Screen>;
  const size = Math.floor((Math.min(width, 520) - 32 - 6) / 3);
  const stat = (n: number, l: string, em: string) => <View style={{ flex: 1, alignItems: 'center', padding: 10, borderRadius: 16, backgroundColor: c.surface2 }}><Text style={{ fontSize: 20 }}>{em}</Text><T style={{ fontSize: 22, fontWeight: '900' }}>{n}</T><XS muted>{l}</XS></View>;
  return (
    <Screen footer={<Button title="🎬 Make a reel" onPress={() => router.push({ pathname: '/event/[id]/reel', params: { id: String(e.id) } })} />}>
      <H2>The night in numbers</H2>
      <Row>{stat(r.stats.photos, 'photos', '📸')}{stat(r.stats.videos, 'videos', '🎥')}{stat(r.stats.contributors, 'shooters', '🤳')}</Row>
      <Row>{stat(r.stats.guests_going, 'came', '🎉')}{stat(r.stats.favourites, 'favourites', '❤️')}{stat(r.my_photos, 'by you', '🙋')}</Row>
      {r.top_photographers.length ? <Card>
        <H3>Top photographers</H3>
        {r.top_photographers.map((t, i) => <Between key={t.user.id}><Row><T style={{ width: 22, fontWeight: '800' }}>{i + 1}</T><Avatar name={t.user.name} url={t.user.avatar_url} size={32} /><T>{t.user.name}</T></Row><Small muted>{t.count}</Small></Between>)}
      </Card> : null}
      <Card><Between><H3>Tagged in</H3><Sticker tone="line" label="Coming soon" /></Between><Small muted>Face matching to find photos you're in.</Small></Card>
      {r.highlights.length ? <>
        <H3>Most loved</H3>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>{r.highlights.map(p => <Image key={p.id} source={{ uri: p.thumb_url }} accessibilityLabel={'Photo by ' + p.by.name} style={{ width: size, height: size, borderRadius: 6 }} contentFit="cover" />)}</View>
      </> : <Empty emoji="📭" title="No photos yet" text="Once guests add photos, your recap fills in." />}
      {reels.data?.length ? <Card>
        <H3>Your reels</H3>
        {reels.data.map(x => <Between key={x.id}><T>🎬 {x.photos.length} photos · {x.track?.title}</T><Button small kind="secondary" title="Play" onPress={() => router.push({ pathname: '/event/[id]/reel', params: { id: String(e.id), reel: String(x.id) } })} /></Between>)}
      </Card> : null}
      {!r.paid ? <Banner action={<Button small title="Upgrade" onPress={() => openPaywall({ reason: 'watermark', eventId: e.id, onSuccess: () => { recap.reload(); reload(); } })} />}>Free reels carry an AfterParty watermark.</Banner> : null}
    </Screen>
  );
}
