import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, appendFile, ApiError, upload } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { useLoad } from '@/lib/use-load';
import type { Design, EventFull } from '@/lib/types';
import { Banner, Button, Empty, ErrorState, Field, Header, Loading, Screen, Seg, Small, T } from '@/components/ui';
import { InviteArt } from '@/components/invite-art';

type AiDesign = Extract<Design, { source: 'ai' }>;

/** Pick an AI design or upload your own. Every option is previewed before it's used. Share appears only after a design is chosen. */
export default function DesignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c, toast, handleError } = useApp(); const router = useRouter();
  const ev = useLoad(() => api<EventFull>('/events/' + id), [id], { refocus: false });
  const [mode, setMode] = useState<'ai' | 'upload'>('ai');
  const [vibe, setVibe] = useState('');
  const [gen, setGen] = useState<AiDesign[]>([]);
  const [generating, setGenerating] = useState(false);
  const [preview, setPreview] = useState<null | AiDesign | { source: 'upload'; image_url: string; local: { uri: string; mime: string } }>(null);
  const [upErr, setUpErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!ev.data) return <><Header title="Invite design" />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  const e = ev.data;

  async function generate() {
    setGenerating(true);
    try { setGen((await api<{ data: AiDesign[] }>(`/events/${e.id}/invite/designs`, { body: { vibe } })).data); }
    catch (x) { if (x instanceof ApiError && x.offline) toast('You\'re offline. AI designs need a connection.', { type: 'offline' }); else toast('Couldn\'t generate designs. Try again.', { type: 'error', actionLabel: 'Retry', onAction: generate }); }
    finally { setGenerating(false); }
  }

  async function pickFile() {
    setUpErr(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled) return;
    const a = r.assets[0];
    const mime = a.mimeType ?? 'image/jpeg';
    if (!/^image\//.test(mime)) { setUpErr('That isn\'t an image. Pick a JPG or PNG.'); return; }
    if ((a.fileSize ?? 0) > 10e6) { setUpErr('That file is over 10 MB. Pick a smaller one.'); return; }
    setPreview({ source: 'upload', image_url: a.uri, local: { uri: a.uri, mime } });
  }

  async function use() {
    if (!preview) return;
    setSaving(true);
    try {
      if (preview.source === 'ai') await api(`/events/${e.id}/invite/design`, { method: 'PUT', body: preview });
      else {
        const form = new FormData();
        // HEIC from iPhones: the picker hands us JPEG when quality < 1; convert explicitly to be safe.
        const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
        const jpg = await manipulateAsync(preview.local.uri, [{ resize: { width: 1600 } }], { compress: 0.9, format: SaveFormat.JPEG });
        await appendFile(form, 'file', jpg.uri, 'invite.jpg', 'image/jpeg');
        await upload(`/events/${e.id}/invite/design/upload`, form);
      }
      toast('Design chosen. You can share your invite now.', { type: 'success' });
      router.replace({ pathname: '/event/[id]/invite', params: { id } });
    } catch (x) {
      if (x instanceof ApiError && x.field('file')) setUpErr(x.field('file')!); else handleError(x);
    } finally { setSaving(false); }
  }

  if (preview) return <>
    <Header title="Preview" onBack={() => setPreview(null)} />
    <Screen footer={<><Button title="Use this design" loading={saving} onPress={use} /><Button kind="ghost" title="Back to designs" onPress={() => setPreview(null)} /></>}>
      <InviteArt design={preview} e={e} title={e.invite.title} message={e.invite.message} />
      <Small muted>This is how it looks in WhatsApp. You can edit the title and message next.</Small>
      {upErr ? <Banner tone="error">{upErr}</Banner> : null}
    </Screen>
  </>;

  return <>
    <Header title="Invite design" sub={e.name} />
    <Screen>
      <Seg label="Design source" value={mode} onChange={setMode} options={[['ai', '✨ AI designs'], ['upload', '📤 Upload your own']]} />
      {mode === 'ai' ? <>
        <Field label="Describe the vibe (optional)" value={vibe} onChangeText={setVibe} placeholder="Gold and royal, haldi yellow, neon disco…" />
        <Button title={gen.length ? 'Make 4 new ones' : '✨ Generate 4 designs'} loading={generating} onPress={generate} />
        {generating ? <Loading label="Generating designs" /> : !gen.length ? <Empty emoji="🎨" title="No designs yet" text="Tap Generate and pick the one you like." /> :
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {gen.map((d, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={'Preview design ' + d.name} onPress={() => setPreview(d)} style={{ width: '48%' }}>
              <InviteArt design={d} e={e} title={e.invite.title} message="" compact />
              <T style={{ fontWeight: '700', marginTop: 4 }}>{d.name}</T>
            </Pressable>)}
          </View>}
      </> : <>
        <T muted>Already have an invite card? Upload it. JPG or PNG, up to 10 MB.</T>
        <Button title="📤 Choose an image" onPress={pickFile} />
        {upErr ? <Banner tone="error">{upErr}</Banner> : null}
      </>}
      {e.invite.design ? <Banner>You already have a design. Choosing a new one replaces it.</Banner> : null}
      <View style={{ height: 1, backgroundColor: c.line }} />
    </Screen>
  </>;
}
