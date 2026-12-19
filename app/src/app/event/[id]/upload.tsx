import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useApp, useColors } from '@/lib/app-state';
import { plural } from '@/lib/format';
import { useUploads, UploadItem } from '@/lib/uploads';
import { AccountNeeded } from '@/components/account-needed';
import { Banner, Between, Button, Empty, H2, Header, IconButton, Progress, Row, Screen, Seg, Small, T } from '@/components/ui';

/** Camera or gallery multi-pick, then a live queue: per-photo progress, retry, cancel with undo, offline wait. */
export default function UploadGate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useApp();
  if (me?.is_guest) return <AccountNeeded title="Add photos" why="To add your photos to the album, create a free account. That way your photos stay yours and you can download them later." next={'/event/' + id + '/upload'} />;
  return <Upload />;
}

function Upload() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const { me, toast, offline, openPaywall } = useApp(); const router = useRouter();
  const { items, add, retry, cancel, restore, clearDone, blockedReason, clearBlocked } = useUploads();
  const [privacy, setPrivacy] = useState<'everyone' | 'only_me'>(me?.default_privacy ?? 'everyone');
  const mine = useMemo(() => items.filter(x => x.eventId === eventId), [items, eventId]);
  const done = mine.filter(x => x.status === 'done').length;
  const failed = mine.filter(x => x.status === 'failed').length;
  const active = mine.filter(x => ['queued', 'preparing', 'uploading', 'waiting'].includes(x.status)).length;
  const celebrated = useRef(false);

  useEffect(() => {
    if (mine.length && !active && !failed && done && !celebrated.current) { celebrated.current = true; toast('Your photos are in! 🎉', { type: 'success' }); }
    if (active) celebrated.current = false;
  }, [active, failed, done, mine.length, toast]);

  useEffect(() => {
    if (blockedReason) { openPaywall({ reason: blockedReason, eventId, onSuccess: () => retry() }); clearBlocked(); }
  }, [blockedReason]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(from: 'camera' | 'library') {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images', 'videos'], quality: 1, allowsMultipleSelection: from === 'library', selectionLimit: 30, orderedSelection: true, videoMaxDuration: 60 };
    if (from === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { toast('Camera access is off. Turn it on in Settings, or pick from your gallery.', { type: 'error' }); return; }
    }
    const r = from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled) return;
    add(eventId, r.assets, privacy);
  }

  return (
    <>
      <Header title="Add photos" sub={offline ? 'Offline · uploads will wait' : undefined} />
      <Screen footer={<Row>
        <Button title="📷 Camera" kind="secondary" onPress={() => pick('camera')} style={{ flex: 1 }} />
        <Button title="🖼️ Gallery" onPress={() => pick('library')} style={{ flex: 1 }} />
      </Row>}>
        <Seg label="Who can see these" value={privacy} onChange={setPrivacy} options={[['everyone', '👀 Everyone at the event'], ['only_me', '🔒 Only me']]} />
        {offline ? <Banner tone="warn">You're offline. Pick photos anyway; they'll upload when you're back.</Banner> : null}
        {!mine.length ? <Empty emoji="📸" title="Add your photos" text="Pick up to 30 at a time. Big photos are shrunk on your phone first, and iPhone HEIC photos become JPG." /> : <>
          <Between>
            <H2>{done} of {mine.length} uploaded</H2>
            {failed ? <Button small kind="secondary" title={`Retry all (${failed})`} onPress={() => retry()} /> : done === mine.length ? <Button small kind="ghost" title="Clear" onPress={() => clearDone(eventId)} /> : null}
          </Between>
          <Progress value={mine.length ? (done + mine.filter(x => x.status === 'uploading').reduce((n, x) => n + x.progress, 0)) / mine.length : 0} />
          {mine.map(x => <Row key={x.id} style={{ paddingVertical: 4 }}>
            <View style={{ width: 56, height: 56, borderRadius: 10, overflow: 'hidden', backgroundColor: c.surface2 }}>
              <Image source={{ uri: x.uri }} style={{ width: 56, height: 56 }} contentFit="cover" />
              {x.kind === 'video' ? <Text style={{ position: 'absolute', bottom: 2, right: 4, color: '#fff', fontSize: 10, fontWeight: '800' }}>▶ {x.duration ? Math.round(x.duration / 1000) + 's' : ''}</Text> : null}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T numberOfLines={1} style={{ fontWeight: '600' }}>{statusText(x)}</T>
              {x.status === 'uploading' || x.status === 'preparing' ? <Progress value={x.status === 'preparing' ? 0.05 : x.progress} /> : null}
              {x.error ? <Small muted>{x.error}</Small> : x.note ? <Small faint>{x.note}</Small> : null}
            </View>
            {x.status === 'failed' || x.status === 'blocked' ? <IconButton label="Retry" icon="↻" onPress={() => retry(x.id)} /> : null}
            {x.status !== 'done' ? <IconButton label="Cancel upload" icon="✕" onPress={() => { const it = cancel(x.id); if (it) toast('Upload cancelled', { actionLabel: 'Undo', onAction: () => restore(it) }); }} /> : <Text style={{ fontSize: 18 }}>✅</Text>}
          </Row>)}
          {done && !active ? <Button kind="secondary" title="See the album" onPress={() => router.replace({ pathname: '/event/[id]', params: { id, tab: 'album' } })} /> : null}
          <Small faint>{plural(mine.length, 'item')} · {privacy === 'only_me' ? 'New picks are private to you' : 'New picks are visible to everyone at the event'}</Small>
        </>}
      </Screen>
    </>
  );
}

function statusText(x: UploadItem) {
  return { queued: 'Waiting to upload', preparing: 'Getting it ready…', uploading: `Uploading ${Math.round(x.progress * 100)}%`, done: 'Uploaded', failed: 'Didn\'t upload', waiting: 'Will upload when you\'re back online', blocked: 'Free plan limit reached' }[x.status];
}
