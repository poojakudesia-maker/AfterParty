import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useLoad } from '@/lib/use-load';
import type { EventCard } from '@/lib/types';
import { fmtDateTime } from '@/lib/format';
import { useApp } from '@/lib/app-state';
import { CoverArt, Empty, ErrorState, H1, Header, Loading, Screen, Small, Sticker, T } from '@/components/ui';

/** Camera tab: pick which event's album the photos go to. A live event comes first. */
export default function CameraTab() {
  const router = useRouter(); const { c } = useApp();
  const ev = useLoad(() => api<{ data: EventCard[] }>('/events').then(r => r.data.filter(e => e.role === 'host' || e.joined || e.my_rsvp)));
  if (!ev.data) return <><Header title="Camera" back={false} />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  const list = [...ev.data].sort((a, b) => (a.status === 'live' ? -1 : b.status === 'live' ? 1 : 0));
  return <><Header title="Camera" back={false} />
    <Screen>
      <H1>Where should these go?</H1>
      {!list.length ? <Empty emoji="📷" title="No albums yet" text="Join an event or create one, then add photos here." /> :
        list.map(e => <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={'Add photos to ' + e.name} onPress={() => router.push({ pathname: '/event/[id]/upload', params: { id: String(e.id) } })}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: e.status === 'live' ? c.hot : c.line }}>
          <View style={{ width: 64, height: 64, borderRadius: 14, overflow: 'hidden' }}><CoverArt cover={e.cover} height={64} radiusTop={false} /></View>
          <View style={{ flex: 1, gap: 2 }}><T style={{ fontWeight: '700' }} numberOfLines={1}>{e.name}</T><Small muted>{fmtDateTime(e.starts_at)}</Small></View>
          {e.status === 'live' ? <Sticker tone="hot" label="● Live" /> : null}
        </Pressable>)}
    </Screen></>;
}
