import { useState } from 'react';
import { useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { Banner, Button, Card, Field, H1, H3, Header, Screen, T } from '@/components/ui';

/** Also the public account-deletion page the Play Store links to (photodump.in/delete-account). */
export default function DeleteAccountPage() {
  const { me } = useApp(); const router = useRouter();
  if (!me) return <><Header title="Delete account" />
    <Screen footer={<Button title="Log in to delete your account" onPress={() => router.push({ pathname: '/login', params: { next: '/delete-account' } })} />}>
      <H1>Delete your PhotoDump account</H1>
      <T muted>Log in, then confirm on this page. Your account, the events you host (with their photos), and every photo you posted to other events are deleted straight away.</T>
      <Card><H3>Can't log in?</H3><T>Email hello@photodump.in from the address on your account, or with the phone number you RSVP'd with, and we'll delete it within 30 days.</T></Card>
      <T muted>Nightly backups are deleted after 14 days, and weekly photo backups after 5 weeks.</T>
    </Screen></>;
  return <DeleteAccount guest={!!me.is_guest} />;
}

function DeleteAccount({ guest }: { guest: boolean }) {
  const { signOut, toast } = useApp(); const router = useRouter();
  const [confirm, setConfirm] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState<ApiError | null>(null); const [busy, setBusy] = useState(false);
  return <><Header title="Delete account" />
    <Screen footer={<Button kind="danger" title="Delete my account" disabled={confirm !== 'DELETE' || (!guest && !password)} loading={busy} onPress={async () => {
      setBusy(true); setErr(null);
      try { await api('/me', { method: 'DELETE', body: { password, confirm } }); await signOut(); toast('Your account is deleted.'); router.replace('/welcome'); }
      catch (x) { if (x instanceof ApiError) setErr(x); } finally { setBusy(false); }
    }} />}>
      <H1>This can't be undone</H1>
      <T muted>Your account, every event you host (with its photos), and every photo you posted to other events will be deleted.</T>
      <Banner tone="warn">Want a copy first? Go back and tap "Export my data".</Banner>
      <Field label="Type DELETE to confirm" value={confirm} onChangeText={setConfirm} autoCapitalize="characters" error={err?.field('confirm')} />
      {!guest ? <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry error={err?.field('password')} /> : null}
    </Screen></>;
}
