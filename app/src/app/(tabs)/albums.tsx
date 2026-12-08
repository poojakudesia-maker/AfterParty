import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDate, plural } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { EventCard } from '@/lib/types';
import { CoverArt, Empty, ErrorState, Header, Loading, Screen, Small, Sticker, T } from '@/components/ui';

/** Album tab: every album I can open, newest first. */
export default function AlbumsTab() {
  const router = useRouter(); const { c } = useApp();
  const ev = useLoad(() => api<{ data: EventCard[] }>('/events').then(r => r.data.filter(e => e.role === 'host' || e.joined || e.my_rsvp).reverse()));
  if (!ev.data) return <><Header title="Albums" back={false} />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  return <><Header title="Albums" back={false} />
    <Screen>
      {!ev.data.length ? <Empty emoji="🖼️" title="No albums yet" text="Albums from events you host or join show up here." /> :
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {ev.data.map(e => <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={e.name + ' album'} onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'album' } })}
            style={{ width: '47%', borderRadius: 18, overflow: 'hidden', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line }}>
            <CoverArt cover={e.cover} height={110} radiusTop={false}>{e.reveal_locked ? <View style={{ position: 'absolute', left: 8, top: 8 }}><Sticker tone="ghost" label="🔒 Locked" /></View> : null}</CoverArt>
            <View style={{ padding: 10 }}><T numberOfLines={1} style={{ fontWeight: '700' }}>{e.name}</T><Small muted>{fmtDate(e.starts_at)} · {plural(e.photo_count, 'photo')}</Small></View>
          </Pressable>)}
        </View>}
    </Screen></>;
}
