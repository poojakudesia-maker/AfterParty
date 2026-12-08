import { useState } from 'react';
import { useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { Banner, Button, Field, H1, Header, Screen, T } from '@/components/ui';

export default function DeleteAccount() {
  const { signOut, toast } = useApp(); const router = useRouter();
  const [confirm, setConfirm] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState<ApiError | null>(null); const [busy, setBusy] = useState(false);
  return <><Header title="Delete account" />
    <Screen footer={<Button kind="danger" title="Delete my account" disabled={confirm !== 'DELETE' || !password} loading={busy} onPress={async () => {
      setBusy(true); setErr(null);
      try { await api('/me', { method: 'DELETE', body: { password, confirm } }); await signOut(); toast('Your account is deleted.'); router.replace('/welcome'); }
      catch (x) { if (x instanceof ApiError) setErr(x); } finally { setBusy(false); }
    }} />}>
      <H1>This can't be undone</H1>
      <T muted>Your account, every event you host (with its photos), and every photo you posted to other events will be deleted.</T>
      <Banner tone="warn">Want a copy first? Go back and tap "Export my data".</Banner>
      <Field label="Type DELETE to confirm" value={confirm} onChangeText={setConfirm} autoCapitalize="characters" error={err?.field('confirm')} />
      <Field label="Your password" value={password} onChangeText={setPassword} secureTextEntry error={err?.field('password')} />
    </Screen></>;
}
