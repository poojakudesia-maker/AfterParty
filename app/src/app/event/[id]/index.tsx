import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDateTime } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { EventFull } from '@/lib/types';
import { ErrorState, Header, IconButton, Loading, Seg } from '@/components/ui';
import { Overview } from '@/components/event/overview';
import { Guests } from '@/components/event/guests';
import { ScheduleTab, MenuTab } from '@/components/event/plan';
import { GamesTab, GiftsTab, DecorTab, PrepTab } from '@/components/event/plan-ideas';
import { AlbumTab } from '@/components/event/album';
import { RecapTab } from '@/components/event/recap';

/** Host: two separate spaces. Planning (no photos in it) and After party (album, recap & reel). */
const PLAN_TABS = [['overview', 'Overview'], ['guests', 'Guests'], ['schedule', 'Schedule'], ['menu', 'Food & drinks'], ['games', 'Games'], ['gifts', 'Gifts'], ['decor', 'Decor'], ['prep', 'To-dos']] as const;
const AFTER_TABS = [['album', 'Album'], ['recap', 'Recap & reel']] as const;
const GUEST_TABS = [['overview', 'Details'], ['album', 'Album'], ['recap', 'Recap']] as const;

export default function EventScreen() {
  const { id, tab: tabParam } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { c, me } = useApp(); const router = useRouter();
  const ev = useLoad(() => api<EventFull>('/events/' + id), [id]);
  const [tab, setTab] = useState<string>(tabParam || 'overview');
  useEffect(() => { if (tabParam) setTab(tabParam); }, [tabParam]);

  if (!ev.data) return <><Header title="" />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  const e = ev.data;
  const host = e.role === 'host';
  const space = AFTER_TABS.some(t => t[0] === tab) ? 'after' : 'plan';
  const tabs = host ? (space === 'after' ? AFTER_TABS : PLAN_TABS) : GUEST_TABS;
  const active = tabs.some(t => t[0] === tab) ? tab : tabs[0][0];
  const props = { e, reload: ev.reload, setEvent: (x: EventFull) => ev.setData(x), go: setTab };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title={e.name} sub={fmtDateTime(e.starts_at)}
        right={host ? <IconButton label="Invite guests" icon="💌" onPress={() => router.push({ pathname: '/event/[id]/invite', params: { id: String(e.id) } })} /> : undefined} />
      {host ? <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <Seg label="Event space" value={space} onChange={v => setTab(v === 'after' ? 'album' : 'overview')} options={[['plan', '🗓️ Plan the event'], ['after', '📸 After party']]} />
      </View> : null}
      <View style={{ borderBottomWidth: 1, borderBottomColor: c.line }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 8 }} accessibilityRole="tablist">
          {tabs.map(([k, l]) => <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: active === k }} onPress={() => setTab(k)}
            style={{ paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: active === k ? c.brand : 'transparent' }}>
            <Text style={{ color: active === k ? c.text : c.text2, fontWeight: '700', fontSize: 14 }}>{l}</Text>
          </Pressable>)}
        </ScrollView>
      </View>
      <View style={{ flex: 1 }}>
        {active === 'overview' ? <Overview {...props} /> : null}
        {active === 'guests' ? <Guests {...props} /> : null}
        {active === 'schedule' ? <ScheduleTab {...props} /> : null}
        {active === 'menu' ? <MenuTab {...props} /> : null}
        {active === 'games' ? <GamesTab {...props} /> : null}
        {active === 'gifts' ? <GiftsTab {...props} /> : null}
        {active === 'decor' ? <DecorTab {...props} /> : null}
        {active === 'prep' ? <PrepTab {...props} /> : null}
        {active === 'album' ? <AlbumTab {...props} /> : null}
        {active === 'recap' ? <RecapTab {...props} /> : null}
      </View>
    </View>
  );
}
