import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDateTime, relDays } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { Cover, Design, Rsvp, Venue } from '@/lib/types';
import { Avatar, Banner, Button, Card, CoverArt, Empty, Field, H1, Header, Loading, Row, Screen, Small, T } from '@/components/ui';
import { InviteArt } from '@/components/invite-art';

type JoinInfo = {
  id: number; name: string; type: string; starts_at: string; ends_at: string | null; venue: Venue | null; cover: Cover; status: string;
  host: { name: string; avatar_url: string | null }; invite: { title: string; message: string | null; design: Design | null };
  going_count: number; is_host: boolean; my_rsvp: Rsvp; joined: boolean;
};

/** What a guest sees from an invite link. Works logged out; RSVP sends you to log in and back here. */
export default function Join() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { me, toast, handleError } = useApp(); const router = useRouter();
  const [paste, setPaste] = useState('');
  const info = useLoad<JoinInfo | null>(() => (token === 'paste' ? Promise.resolve(null) : api<JoinInfo>('/join/' + token)), [token, me?.id]);
  const [busy, setBusy] = useState<string | null>(null);

  if (token === 'paste') return <><Header title="Open an invite" /><Screen footer={<Button title="Open" onPress={() => {
    const m = paste.trim().match(/(?:\/i\/|join\/)?([a-z0-9]{8,32})\/?$/i);
    if (m) router.replace({ pathname: '/join/[token]', params: { token: m[1].toLowerCase() } }); else toast('That doesn\'t look like an AfterParty link.', { type: 'error' });
  }} />}>
    <H1>Got an invite link?</H1><T muted>Paste the link the host sent you on WhatsApp.</T>
    <Field label="Invite link" value={paste} onChangeText={setPaste} placeholder="https://…/i/ab12cd34ef56" autoCapitalize="none" />
  </Screen></>;

  if (info.loading && !info.data) return <><Header title="" /><Loading /></>;
  if (info.error) {
    const e = info.error as ApiError;
    if (e.status === 410) return <><Header title="" /><Empty emoji="⌛" title="This invite link has expired" text={`${e.data?.name ?? 'This event'} is archived. Ask ${e.data?.host?.name ?? 'the host'} to reactivate it if you still want in.`} /></>;
    return <><Header title="" /><Empty emoji="🔍" title={e.status === 404 ? 'We couldn\'t find this event' : 'That didn\'t load'} text={e.message} action={<Button title="Go home" onPress={() => router.replace(me ? '/home' : '/welcome')} />} /></>;
  }
  const j = info.data!;
  const loginFirst = () => router.push({ pathname: '/login', params: { mode: 'register', next: '/join/' + token } });

  async function rsvp(v: 'going' | 'maybe' | 'no') {
    if (!me) { loginFirst(); return; }
    setBusy(v);
    try { await api(`/join/${token}/rsvp`, { body: { rsvp: v } }); info.reload(); toast(v === 'going' ? 'See you there 🎉' : 'RSVP saved', { type: 'success' }); }
    catch (x) { handleError(x); } finally { setBusy(null); }
  }
  async function joinAlbum() {
    if (!me) { loginFirst(); return; }
    setBusy('album');
    try { const r = await api<{ event_id: number }>(`/join/${token}/album`, { body: {} }); router.replace({ pathname: '/event/[id]', params: { id: String(r.event_id), tab: 'album' } }); }
    catch (x) { handleError(x); } finally { setBusy(null); }
  }

  return <>
    <Header title="" onBack={() => router.replace(me ? '/home' : '/welcome')} />
    <Screen footer={<Button title={j.joined || j.is_host ? 'Open the album' : '📸 Join the album'} loading={busy === 'album'} onPress={joinAlbum} />}>
      {j.is_host ? <Banner>👀 This is what your guests see.</Banner> : null}
      {j.invite.design ? <InviteArt design={j.invite.design} e={j} title={j.invite.title} message={j.invite.message ?? ''} /> : <View style={{ borderRadius: 22, overflow: 'hidden' }}><CoverArt cover={j.cover} height={180} /></View>}
      <H1>{j.name}</H1>
      <Row><Avatar name={j.host.name} url={j.host.avatar_url} size={28} /><T muted>Hosted by {j.host.name}</T></Row>
      <T>📅 {relDays(j.starts_at)} · {fmtDateTime(j.starts_at)}</T>
      <T>📍 {j.venue ? j.venue.name + (j.venue.area ? ', ' + j.venue.area : '') : 'Venue to be announced'}</T>
      {j.going_count ? <Small muted>{j.going_count} going</Small> : null}
      {!j.is_host ? <Card>
        <T style={{ fontWeight: '700' }}>{j.my_rsvp ? 'Your RSVP (tap to change)' : 'Are you coming?'}</T>
        <Row>{(['going', 'maybe', 'no'] as const).map(v => <Button key={v} small loading={busy === v} kind={j.my_rsvp === v ? 'primary' : 'secondary'} title={{ going: '🎉 Going', maybe: '🤔 Maybe', no: '🙅 Can\'t' }[v]} onPress={() => rsvp(v)} style={{ flex: 1 }} />)}</Row>
        {!me ? <Small faint>You'll make a quick account first, then come right back here.</Small> : null}
      </Card> : null}
    </Screen>
  </>;
}
