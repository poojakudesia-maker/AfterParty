import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useColors } from '@/lib/app-state';
import { fmtDateTime, relDays } from '@/lib/format';
import { radius } from '@/lib/theme';
import type { EventCard as E } from '@/lib/types';
import { AvatarStack, Between, Button, Card, CoverArt, H3, Small, Sticker } from './ui';

/** Hosted events are outlined and get two doors: planning before the day, photos and reels after it. */
export function EventCard({ e }: { e: E }) {
  const c = useColors(); const router = useRouter();
  const host = e.role === 'host';
  const open = () => router.push(host ? { pathname: '/event/[id]', params: { id: String(e.id) } }
    : e.my_rsvp || e.joined ? { pathname: '/event/[id]', params: { id: String(e.id), tab: 'album' } } : { pathname: '/event/[id]', params: { id: String(e.id) } });
  const plan = { label: '🗓️ Plan the event', go: () => router.push({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'schedule' } }) };
  const after = e.status === 'past' ? { label: '🎬 Reels & photos', go: () => router.push({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'recap' } }) }
    : { label: e.status === 'live' ? '📸 Live album' : '📸 After party', go: () => router.push({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'album' } }) };
  const [first, second] = e.status === 'upcoming' ? [plan, after] : [after, plan];
  return (
    <Card onPress={open} accessibilityLabel={e.name + (host ? ', you\'re hosting' : '')} style={[{ padding: 0, gap: 0, overflow: 'hidden' }, host && { borderColor: c.brand, borderWidth: 2 }, e.status === 'past' && { opacity: 0.94 }]}>
      <CoverArt cover={e.cover}>
        <View style={{ position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 6, flexWrap: 'wrap', right: 12 }}>
          {!host ? <Sticker tilt label="💌 You're invited" /> : e.is_client ? <Sticker tone="line" label={'🗂️ Client: ' + (e.client_name ?? '')} /> : <Sticker tone="ghost" label="👑 Hosting" />}
          {e.status === 'live' ? <Sticker tone="hot" label="● Live" /> : null}
          {e.reveal_locked && e.reveal_at ? <Sticker tone="ghost" label={'🔒 Reveal ' + relDays(e.reveal_at).toLowerCase()} /> : null}
          {e.archived ? <Sticker tone="ghost" label="Archived" /> : null}
        </View>
      </CoverArt>
      <View style={{ padding: 16, gap: 4 }}>
        <H3 style={{ fontSize: 19 }}>{e.name}</H3>
        <Small muted>{relDays(e.starts_at)} · {fmtDateTime(e.starts_at)}</Small>
        <Small muted>{e.venue ? e.venue.name + (e.venue.area ? ', ' + e.venue.area : '') : 'Venue to be decided'}</Small>
        <Between style={{ marginTop: 8 }}>
          <AvatarStack names={e.going_preview.map(g => g.name)} />
          <Small muted>{host ? `${e.going_count} going · ${e.photo_count} photos` : e.my_rsvp ? 'You: ' + { going: 'Going', maybe: 'Maybe', no: 'Can\'t make it' }[e.my_rsvp] : 'Tap to RSVP'}</Small>
        </Between>
      </View>
      {host ? <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 16 }}>
        <Button small title={first.label} onPress={first.go} style={{ flex: 1, borderRadius: radius.pill }} />
        <Button small kind="secondary" title={second.label} onPress={second.go} style={{ flex: 1 }} />
      </View> : null}
    </Card>
  );
}
