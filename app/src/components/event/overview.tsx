import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, appendFile, upload } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDateTime, plural, relDays } from '@/lib/format';
import type { EventFull } from '@/lib/types';
import { Banner, Between, Button, Card, CoverArt, H2, H3, Row, Screen, Small, Sticker, T } from '../ui';
import { InviteArt } from '../invite-art';
import type { TabProps } from './types';

export function Overview({ e, setEvent, go, reload }: TabProps) {
  const router = useRouter(); const { handleError, toast, c, openPaywall } = useApp();
  const host = e.role === 'host';
  const id = String(e.id);

  async function changeCover() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, allowsEditing: true, aspect: [16, 9] });
    if (r.canceled) return;
    try {
      const form = new FormData();
      await appendFile(form, 'file', r.assets[0].uri, 'cover.jpg', r.assets[0].mimeType ?? 'image/jpeg');
      setEvent(await upload<EventFull>(`/events/${e.id}/cover`, form));
      toast('Cover updated', { type: 'success' });
    } catch (x) { handleError(x); }
  }

  async function rsvp(v: 'going' | 'maybe' | 'no') {
    try { await api(`/join/${e.invite.token}/rsvp`, { body: { rsvp: v } }); setEvent({ ...e, my_rsvp: v }); toast('RSVP updated', { type: 'success' }); }
    catch (x) { handleError(x); }
  }

  return (
    <Screen>
      <View style={{ borderRadius: 22, overflow: 'hidden' }}>
        <CoverArt cover={e.cover} height={150}>
          {e.status === 'live' ? <View style={{ position: 'absolute', left: 12, top: 12 }}><Sticker tone="hot" label="● Live now" /></View> : null}
        </CoverArt>
      </View>
      {host ? <Button kind="ghost" small title="🖼️ Change cover photo" onPress={changeCover} /> : null}
      <Card>
        <H2>{e.name}</H2>
        <T muted>📅 {relDays(e.starts_at)} · {fmtDateTime(e.starts_at)}</T>
        <T muted>📍 {e.venue ? e.venue.name + (e.venue.area ? ', ' + e.venue.area : '') : 'Venue to be decided'}</T>
        {!host ? <T muted>👑 Hosted by {e.host.name}</T> : null}
      </Card>

      {host && e.rsvp_counts ? <Card>
        <Between><H3>RSVPs</H3><Button small kind="ghost" title="See guests" onPress={() => go('guests')} /></Between>
        <Row gap={16}>
          {([['going', '🎉', c.mint], ['maybe', '🤔', c.sun], ['no', '🙅', c.danger], ['none', '⏳', c.text3]] as const).map(([k, em]) =>
            <View key={k} style={{ alignItems: 'center', flex: 1 }}><T style={{ fontSize: 22, fontWeight: '800' }}>{e.rsvp_counts![k]}</T><Small muted>{em} {k === 'none' ? 'waiting' : k}</Small></View>)}
        </Row>
        {e.limits.guests ? <Small faint>{e.guest_count} of {e.limits.guests} guests on the Free plan</Small> : null}
      </Card> : null}

      {host ? <Card tone={e.invite.design ? undefined : 'sun'}>
        <Between><H3>Invite</H3>{e.invite.sent ? <Sticker tone="line" label={plural(e.invite.sent, 'share')} /> : null}</Between>
        {e.invite.design ? <InviteArt design={e.invite.design} e={e} title={e.invite.title} message={e.invite.message} compact /> : <T muted>Pick one of 60 ready-made designs or upload your own. Share opens once you've chosen one.</T>}
        <Button title={e.invite.design ? 'Change design' : '🎨 Choose invite design'} kind={e.invite.design ? 'secondary' : 'primary'} small onPress={() => router.push({ pathname: '/event/[id]/design', params: { id } })} />
        {e.invite.design && e.invite.sharing_open ? <Button small title="💌 Share invite" onPress={() => router.push({ pathname: '/event/[id]/invite', params: { id } })} /> : null}
        {e.invite.design && !e.invite.sharing_open ? <Small faint>Invites close once the event starts. Guests can still join with the QR code.</Small> : null}
      </Card> : null}

      {!host ? <Card>
        <H3>Your RSVP</H3>
        <Row>{(['going', 'maybe', 'no'] as const).map(v => <Button key={v} small kind={e.my_rsvp === v ? 'primary' : 'secondary'} title={{ going: '🎉 Going', maybe: '🤔 Maybe', no: '🙅 Can\'t' }[v]} onPress={() => rsvp(v)} style={{ flex: 1 }} />)}</Row>
      </Card> : null}

      {e.reveal_locked && e.reveal_at ? <Banner>🔒 The album opens {relDays(e.reveal_at).toLowerCase()} at {new Date(e.reveal_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.</Banner> : null}

      <Row>
        {host ? <Button small kind="secondary" title="🗓️ Schedule" onPress={() => go('schedule')} style={{ flex: 1 }} /> : null}
        {host ? <Button small kind="secondary" title="🍛 Food & drinks" onPress={() => go('menu')} style={{ flex: 1 }} /> : null}
        {!host ? <Button small title="📸 Add photos" onPress={() => router.push({ pathname: '/event/[id]/upload', params: { id } })} style={{ flex: 1 }} /> : null}
      </Row>
      {host ? <Button small kind="ghost" title="👀 Preview what guests see" onPress={() => router.push({ pathname: '/join/[token]', params: { token: e.invite.token } })} /> : null}
      {host && !e.paid ? <Banner action={<Button small title="Upgrade" onPress={() => openPaywall({ reason: 'upgrade', eventId: e.id, onSuccess: reload })} />}>On Free: 50 guests, 30 photos each, watermark on reels.</Banner> : null}
    </Screen>
  );
}
