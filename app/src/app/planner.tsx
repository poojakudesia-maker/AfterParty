import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDate } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { EventCard, Planner } from '@/lib/types';
import { Banner, Between, Button, Card, CoverArt, Empty, ErrorState, H1, H3, Header, Loading, Progress, Row, Screen, Small, T } from '@/components/ui';

type Dash = { planner: Planner; read_only: boolean; stats: { events: number; upcoming: number; guests: number }; next: EventCard | null; events: (EventCard & { tasks: number; tasks_done: number })[] };

export default function PlannerScreen() {
  const router = useRouter(); const { me, openPaywall, refreshMe, handleError, toast, c } = useApp();
  const d = useLoad(() => api<Dash>('/planner'));
  if (!me) return null;
  if (me.planner.status === 'none') return <><Header title="Planner Pro" /><Screen footer={<Button title="Start 14-day free trial" onPress={async () => {
    try { await api('/planner/trial', { body: {} }); await refreshMe(); d.reload(); toast('Trial started 🎉', { type: 'success' }); } catch (x) { handleError(x); }
  }} />}>
    <Empty emoji="🗂️" title="Run every client's event from one place" text="Client events, your branding on invites, and everything in the Wedding Pass. Free for 14 days, then ₹2,999 a month." />
  </Screen></>;
  if (!d.data) return <><Header title="Planner Pro" />{d.error ? <ErrorState error={d.error} onRetry={d.reload} /> : <Loading />}</>;
  const x = d.data;
  return <><Header title="Planner Pro" sub={x.planner.status === 'trial' ? `Trial · ${x.planner.days_left} days left` : x.planner.status === 'active' ? 'Active' : 'Expired'} />
    <Screen footer={x.read_only ? <Button title="Renew Planner Pro" onPress={() => openPaywall({ reason: 'planner', onSuccess: d.reload })} /> : <Button title="＋ Add client event" onPress={() => router.push({ pathname: '/create', params: { client: '1' } })} />}>
      {x.planner.status === 'trial' && x.planner.days_left <= 3 ? <Banner tone="warn" action={<Button small title="Subscribe" onPress={() => openPaywall({ reason: 'planner', onSuccess: d.reload })} />}>Your trial ends in {x.planner.days_left} days.</Banner> : null}
      {x.read_only ? <Banner tone="error">Your plan has ended. Client events are read-only until you renew.</Banner> : null}
      <Row>{[['Events', x.stats.events], ['Upcoming', x.stats.upcoming], ['Guests', x.stats.guests]].map(([l, n]) =>
        <View key={l} style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center' }}><T style={{ fontSize: 22, fontWeight: '900' }}>{n}</T><Small muted>{l}</Small></View>)}</Row>
      {x.next ? <Card tone="brand"><Small muted>Next up</Small><H3>{x.next.name}</H3><Small muted>{x.next.client_name} · {fmtDate(x.next.starts_at)}</Small>
        <Row><Button small title="Open plan" onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(x.next!.id), tab: 'schedule' } })} style={{ flex: 1 }} />
          <Button small kind="secondary" title="Guests" onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(x.next!.id), tab: 'guests' } })} style={{ flex: 1 }} /></Row></Card> : null}
      {!x.events.length ? <Empty emoji="📋" title="No client events yet" text="Add your first one to start planning." /> : <H1 style={{ fontSize: 20 }}>Client events</H1>}
      {x.events.map(e => <Card key={e.id} onPress={() => router.push({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'schedule' } })} accessibilityLabel={e.name}>
        <Row><View style={{ width: 52, height: 52, borderRadius: 12, overflow: 'hidden' }}><CoverArt cover={e.cover} height={52} radiusTop={false} /></View>
          <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }} numberOfLines={1}>{e.name}</T><Small muted>{e.client_name} · {fmtDate(e.starts_at)}</Small></View></Row>
        <Between><Small muted>{e.tasks ? `${e.tasks_done}/${e.tasks} to-dos` : 'Plan not started'}</Small><Small muted>{e.going_count} going</Small></Between>
        {e.tasks ? <Progress value={e.tasks_done / e.tasks} /> : null}
      </Card>)}
    </Screen></>;
}
