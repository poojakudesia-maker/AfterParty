import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, appendFile, ApiError, upload } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { useFrame } from '@/lib/frame';
import { useLoad } from '@/lib/use-load';
import type { Design, EventFull, InviteTemplate } from '@/lib/types';
import { Banner, Button, Chip, Chips, ErrorState, Header, Loading, Screen, Seg, Small, T } from '@/components/ui';
import { InviteArt } from '@/components/invite-art';

type Preview = Extract<Design, { source: 'template' }> | { source: 'upload'; image_url: string; local: { uri: string; mime: string } };

/**
 * Pick one of 60 ready-made designs (10 per vibe theme) or upload your own.
 * The event's own theme is shown first; every design is drawn live with the event's details.
 */
export default function DesignScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { catalog, toast, handleError } = useApp(); const router = useRouter(); const { width } = useFrame();
  const ev = useLoad(() => api<EventFull>('/events/' + id), [id], { refocus: false });
  const [mode, setMode] = useState<'library' | 'upload'>('library');
  const [theme, setTheme] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [upErr, setUpErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const themes = useMemo(() => {
    const all = catalog?.themes ?? [];
    const mine = ev.data?.theme;
    return mine ? [...all.filter(t => t.id === mine), ...all.filter(t => t.id !== mine)] : all;
  }, [catalog, ev.data?.theme]);
  const active = theme ?? themes[0]?.id ?? null;
  const designs: InviteTemplate[] = (catalog?.invite_templates ?? []).filter(t => t.theme === active);

  if (!ev.data) return <><Header title="Invite design" />{ev.error ? <ErrorState error={ev.error} onRetry={ev.reload} /> : <Loading />}</>;
  const e = ev.data;
  const cardW = Math.floor((width - 32 - 12) / 2);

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
      if (preview.source === 'template') await api(`/events/${e.id}/invite/design`, { method: 'PUT', body: preview });
      else {
        const form = new FormData();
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
    <Header title={preview.source === 'template' ? preview.name : 'Your design'} sub="Preview" onBack={() => setPreview(null)} />
    <Screen footer={<><Button title="Use this design" loading={saving} onPress={use} /><Button kind="ghost" title="Back to designs" onPress={() => setPreview(null)} /></>}>
      <InviteArt design={preview} e={e} title={e.invite.title} />
      <Small muted center>Your event's name, date, time and venue fill in by themselves. You can change the title on the next screen.</Small>
      {upErr ? <Banner tone="error">{upErr}</Banner> : null}
    </Screen>
  </>;

  return <>
    <Header title="Invite design" sub={e.name} />
    <Screen>
      <Seg label="Design source" value={mode} onChange={setMode} options={[['library', '🎨 Designs'], ['upload', '📤 Upload your own']]} />
      {e.invite.design ? <Banner>You already have a design. Choosing a new one replaces it.</Banner> : null}
      {mode === 'library' ? <>
        <Chips>{themes.map(t => <Chip key={t.id} label={`${t.emoji} ${t.label}${t.id === e.theme ? ' · your vibe' : ''}`} selected={active === t.id} onPress={() => setTheme(t.id)} />)}</Chips>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {designs.map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={'Preview design ' + t.name} onPress={() => setPreview({ source: 'template', tpl: t.id, name: t.name })} style={{ width: cardW, gap: 6 }}>
            <InviteArt design={{ source: 'template', tpl: t.id, name: t.name }} e={e} title={e.invite.title} width={cardW} />
            <T style={{ fontWeight: '700' }} numberOfLines={1}>{t.name}</T>
          </Pressable>)}
        </View>
      </> : <>
        <T muted>Already have an invite card? Upload it. JPG or PNG, up to 10 MB.</T>
        <Button title="📤 Choose an image" onPress={pickFile} />
        {upErr ? <Banner tone="error">{upErr}</Banner> : null}
      </>}
    </Screen>
  </>;
}
