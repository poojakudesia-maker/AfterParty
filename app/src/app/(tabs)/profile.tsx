import { useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api, appendFile, upload } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { shareText } from '@/lib/save';
import type { Me } from '@/lib/types';
import { Avatar, Between, Button, Card, Field, H2, H3, Header, Row, Screen, Seg, Small, T } from '@/components/ui';

export default function Profile() {
  const { me, setMe, signOut, toast, handleError, c } = useApp(); const router = useRouter();
  const [name, setName] = useState(me?.name ?? ''); const [editing, setEditing] = useState(false);
  if (!me) return null;

  const patch = async (body: Partial<Me> | Record<string, unknown>, msg?: string) => {
    try { setMe(await api<Me>('/me', { method: 'PATCH', body })); if (msg) toast(msg, { type: 'success' }); } catch (x) { handleError(x); }
  };
  async function avatar() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (r.canceled) return;
    try { const f = new FormData(); await appendFile(f, 'file', r.assets[0].uri, 'avatar.jpg', 'image/jpeg'); setMe(await upload<Me>('/me/avatar', f)); } catch (x) { handleError(x); }
  }
  const notifs = [['uploads', 'New photos in my events'], ['reveal', 'Album reveals'], ['rsvps', 'RSVPs to my events'], ['reminders', 'To-do reminders']] as const;

  return <><Header title="Profile" back={false} />
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={avatar}><Avatar name={me.name} url={me.avatar_url} size={84} /></Pressable>
        {editing ? <Row style={{ width: '100%' }}><Field value={name} onChangeText={setName} style={{ flex: 1 }} accessibilityLabel="Your name" />
          <Button small title="Save" onPress={async () => { if (name.trim().length < 2) { toast('Name is too short', { type: 'error' }); return; } await patch({ name: name.trim() }, 'Name updated'); setEditing(false); }} /></Row>
          : <><H2>{me.name}</H2><Small muted>{me.email ?? (me.phone ? 'Guest · ' + me.phone : 'Guest')}</Small>{me.is_guest ? <Button small title="Create a free account" onPress={() => router.push({ pathname: '/login', params: { mode: 'register', next: '/home' } })} /> : null}<Button small kind="ghost" title="Edit name" onPress={() => setEditing(true)} /></>}
      </Card>

      <Card>
        <H3>New uploads are visible to</H3>
        <Seg label="Default privacy" value={me.default_privacy} onChange={v => patch({ default_privacy: v }, 'Saved')} options={[['everyone', 'Everyone at the event'], ['only_me', 'Only me']]} />
        <Small faint>You can change it per photo too.</Small>
      </Card>
      <Card>
        <H3>Theme</H3>
        <Seg label="Theme" value={me.theme} onChange={v => patch({ theme: v })} options={[['system', '📱 Auto'], ['dark', '🌙 Dark'], ['light', '☀️ Light']]} />
      </Card>
      <Card>
        <H3>Notifications</H3>
        {notifs.map(([k, l]) => <Between key={k} style={{ minHeight: 44 }}><T style={{ flex: 1 }}>{l}</T>
          <Switch accessibilityLabel={l} value={me.notify[k]} onValueChange={v => patch({ notify: { ...me.notify, [k]: v } })} trackColor={{ true: c.brand, false: c.line }} /></Between>)}
      </Card>
      <Card>
        <H3>Plans</H3>
        <Button kind="secondary" title="💎 Pricing & passes" onPress={() => router.push('/pricing')} />
        <Button kind="secondary" title={'🗂️ Planner Pro' + (me.planner.status !== 'none' ? ' · ' + me.planner.status : '')} onPress={() => router.push('/planner')} />
      </Card>
      <Card>
        <H3>Your data</H3>
        <Button kind="secondary" title="📦 Export my data" onPress={async () => {
          try { const data = await api('/me/export'); await shareText('photodump-export.json', JSON.stringify(data, null, 2)); }
          catch (x) { handleError(x); }
        }} />
        <Button kind="ghost" title="Log out" onPress={async () => { await signOut(); router.replace('/welcome'); }} />
        <Button kind="ghost" title="Privacy policy" onPress={() => router.push('/privacy')} />
        <Button kind="ghost" title="Terms of use" onPress={() => router.push('/terms')} />
        <Button kind="ghost" title="Delete account" onPress={() => router.push('/delete-account')} />
      </Card>
      <View style={{ height: 20 }} />
    </Screen></>;
}
