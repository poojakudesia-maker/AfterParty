import { useEffect, useRef, useState } from 'react';
import { Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import QRCode from 'react-native-qrcode-svg';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { useLoad } from '@/lib/use-load';
import type { EventFull } from '@/lib/types';
import { Banner, Button, ErrorState, Field, H2, Header, Loading, Row, Screen, Sheet, Small, T } from '@/components/ui';
import { InviteArt } from '@/components/invite-art';
import type { ViewRef } from '@/components/invite-card';
import { shareCardImage } from '@/lib/capture';

/** Edit the words, preview, then share. Needs a chosen design, and closes once the event starts. */
/** What lands in WhatsApp: the title, the host's note, the link, then why the app is worth opening. */
function inviteText(title: string, message: string, url: string) {
  const t = title.trim();
  const head = /\p{Extended_Pictographic}\s*$/u.test(t) ? t : `${t} 🎉`;
  return [head, message.trim(), url, WHY].join('\n\n');
}
const WHY = `Why PhotoDump works for small events:

• One link handles the RSVP and the shared album, so there's nothing else to set up.
• Guests add their photos straight from their phones, so everyone's pictures end up in one place.
• It's free to start and simple enough for a family party or a group of friends.`;

export default function InviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { toast, handleError } = useApp(); const router = useRouter();
  const ev = useLoad(() => api<EventFull>('/events/' + id), [id]);
  const [title, setTitle] = useState(''); const [message, setMessage] = useState('');
  const [qr, setQr] = useState(false);
  const card = useRef<ViewRef>(null);
  const [imaging, setImaging] = useState(false);
  useEffect(() => { if (ev.data) { setTitle(ev.data.invite.title); setMessage(ev.data.invite.message); } }, [ev.data?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ev.data) return <><Header title="Invite" />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  const e = ev.data;
  const canShare = !!title.trim() && !!message.trim();

  async function share() {
    try {
      if (title !== e.invite.title || message !== e.invite.message) await api(`/events/${e.id}/invite`, { method: 'PATCH', body: { title, message } });
      const r = await Share.share({ message: inviteText(title, message, e.invite.url), title });
      if (r.action === Share.sharedAction) { ev.setData(await api<EventFull>(`/events/${e.id}/invite/shared`, { body: { count: 1 } })); toast('Invite sent 💌', { type: 'success' }); }
    } catch (x) { handleError(x); }
  }

  // The card as a picture for WhatsApp status or Instagram. The text and link go on the clipboard to paste alongside.
  async function shareImage() {
    if (!card.current) return;
    setImaging(true);
    try {
      const text = inviteText(title, message, e.invite.url);
      await Clipboard.setStringAsync(text);
      const how = await shareCardImage(card.current, (e.name || 'invite').replace(/[^\w\- ]+/g, '').trim() || 'invite', text);
      toast(how === 'downloaded' ? 'Image saved. The invite text and link are copied too.' : 'Invite text and link copied. Paste them with the image.', { type: 'success' });
    } catch (x) {
      if ((x as Error)?.name !== 'AbortError') toast('Couldn\'t make the image. Try again, or share the link instead.', { type: 'error' });
    } finally { setImaging(false); }
  }

  if (!e.invite.design) return <><Header title="Invite" /><Screen>
    <Banner>Choose an invite design first. Then you can share it.</Banner>
    <Button title="🎨 Choose design" onPress={() => router.replace({ pathname: '/event/[id]/design', params: { id } })} />
  </Screen></>;

  return <>
    <Header title="Invite" sub={e.name} />
    <Screen footer={e.invite.sharing_open ? <>
      <Row>
        <Button kind="secondary" title="QR" onPress={() => setQr(true)} style={{ width: 90 }} />
        <Button title="💬 Share invite" disabled={!canShare} onPress={share} style={{ flex: 1 }} />
      </Row>
      <Button kind="secondary" title="🖼️ Share as image" loading={imaging} disabled={!canShare} onPress={shareImage} />
    </> : <Button kind="secondary" title="Show QR for the album" onPress={() => setQr(true)} />}>
      {!e.invite.sharing_open ? <Banner tone="warn">This event has started, so invites can't be shared any more. Guests at the venue can still scan the QR to join the album.</Banner> : null}
      <InviteArt ref={card} design={e.invite.design} e={e} title={title || e.name} message={message} />
      <Button small kind="ghost" title="Change design" onPress={() => router.push({ pathname: '/event/[id]/design', params: { id } })} />
      <Field label="Title" value={title} onChangeText={setTitle} maxLength={80} error={!title.trim() ? 'Add a title.' : null} />
      <Field label="Message" value={message} onChangeText={setMessage} multiline maxLength={600} error={!message.trim() ? 'Add a message.' : null} />
      <Row><T style={{ flex: 1 }} numberOfLines={1}>{e.invite.url}</T><Button small kind="secondary" title="Copy link" onPress={async () => { await Clipboard.setStringAsync(e.invite.url); toast('Link copied', { type: 'success' }); }} /></Row>
      {e.invite.sent ? <Small faint>Shared {e.invite.sent} time{e.invite.sent > 1 ? 's' : ''}</Small> : null}
    </Screen>
    <Sheet visible={qr} onClose={() => setQr(false)} title="Scan to join">
      <View style={{ alignItems: 'center', padding: 16, backgroundColor: '#fff', borderRadius: 20 }}><QRCode value={e.invite.url} size={220} /></View>
      <H2 center>{e.name}</H2>
      <T muted center>Print it for the tables. Guests scan, RSVP and their photos go to the album.</T>
    </Sheet>
  </>;
}
