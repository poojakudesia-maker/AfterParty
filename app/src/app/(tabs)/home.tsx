import { Image, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { firstName, plural } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import { drafts, EVENT_DRAFT, type EventDraft } from '@/lib/drafts';
import type { EventCard as E } from '@/lib/types';
import { EventCard } from '@/components/event-card';
import { Avatar, Banner, Between, Button, Empty, ErrorState, H1, H2, IconButton, Loading, Screen, T } from '@/components/ui';

export default function Home() {
  const { me, c } = useApp(); const router = useRouter(); const ins = useSafeAreaInsets();
  const { data, error, loading, reload } = useLoad(() => api<{ data: E[] }>('/events').then(r => r.data));
  const draft = useLoad(() => drafts.get<EventDraft>(EVENT_DRAFT), []);
  const d = draft.data;
  const draftCard = d ? <Banner action={<Button small title="Finish" onPress={() => router.push(d.client ? '/create?client=1' : '/create')} />}>
    📝 {d.f.name ? `"${d.f.name}"` : 'Your new event'} isn't finished yet. Step {d.step + 1} of 5.
  </Banner> : null;

  const top = <Between style={{ paddingTop: ins.top + 6, paddingHorizontal: 16, paddingBottom: 4, backgroundColor: c.bg }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Image source={require('../../../assets/images/logo-192.png')} style={{ width: 34, height: 34 }} accessibilityIgnoresInvertColors />
      <Text style={{ fontSize: 22, fontWeight: '900', color: c.text }}>photo<Text style={{ color: c.brand }}>dump</Text></Text>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {me && me.planner.status !== 'none' ? <IconButton label="Planner dashboard" icon="💼" onPress={() => router.push('/planner')} /> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => router.push('/profile')} style={{ padding: 6 }}><Avatar name={me?.name} url={me?.avatar_url} size={32} /></Pressable>
    </View>
  </Between>;

  if (!data && loading) return <View style={{ flex: 1, backgroundColor: c.bg }}>{top}<Loading /></View>;
  if (!data && error) return <View style={{ flex: 1, backgroundColor: c.bg }}>{top}<ErrorState error={error} onRetry={reload} /></View>;
  const events = data ?? [];
  const upcoming = events.filter(e => e.status !== 'past');
  const past = events.filter(e => e.status === 'past').reverse();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {top}
      {!events.length ? <Screen>{draftCard}<Empty emoji="🎈" title="Your first party starts here" text="Create an event, invite your people, and every photo lands in one album."
        action={<><Button title="Create an event" icon="＋" onPress={() => router.push('/create')} /><Button kind="ghost" title="Got an invite link?" onPress={() => router.push('/join/paste')} /></>} /></Screen> :
        <Screen footer={<Button title="Create event" icon="＋" onPress={() => router.push('/create')} />}>
          {draftCard}
          <View><H1>Hey {firstName(me?.name)} 👋</H1><T muted>{upcoming.length ? `You've got ${plural(upcoming.length, 'party', 'parties')} coming up.` : 'Nothing planned yet. Fix that?'}</T></View>
          {upcoming.length ? <><H2>Coming up</H2>{upcoming.map(e => <EventCard key={e.id} e={e} />)}</> : null}
          {past.length ? <><H2>Past</H2>{past.map(e => <EventCard key={e.id} e={e} />)}</> : null}
        </Screen>}
    </View>
  );
}
