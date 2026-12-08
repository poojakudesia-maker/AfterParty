import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { Banner, Button, Field, H1, Header, Screen, T } from '@/components/ui';

export default function Forgot() {
  const p = useLocalSearchParams<{ email?: string }>();
  const { toast } = useApp(); const router = useRouter();
  const [step, setStep] = useState<'ask' | 'reset'>('ask');
  const [email, setEmail] = useState(p.email ?? ''); const [code, setCode] = useState(''); const [pw, setPw] = useState('');
  const [err, setErr] = useState<ApiError | null>(null); const [busy, setBusy] = useState(false); const [note, setNote] = useState('');

  async function go() {
    setBusy(true); setErr(null);
    try {
      if (step === 'ask') { const r = await api<{ message: string }>('/auth/forgot', { body: { email } }); setNote(r.message); setStep('reset'); }
      else { await api('/auth/reset', { body: { email, token: code.trim(), password: pw } }); toast('Password changed. Log in now.', { type: 'success' }); router.replace('/login'); }
    } catch (e) { if (e instanceof ApiError) setErr(e); } finally { setBusy(false); }
  }
  return (
    <>
      <Header title="Reset password" />
      <Screen footer={<Button title={step === 'ask' ? 'Email me a code' : 'Set new password'} loading={busy} onPress={go} />}>
        <H1>{step === 'ask' ? 'Forgot your password?' : 'Check your email'}</H1>
        <T muted>{step === 'ask' ? 'We\'ll email you a reset code.' : note + ' Paste the code here and pick a new password.'}</T>
        {err && !Object.keys(err.errors).length ? <Banner tone="error">{err.message}</Banner> : null}
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={err?.field('email')} editable={step === 'ask'} />
        {step === 'reset' ? <>
          <Field label="Reset code" value={code} onChangeText={setCode} autoCapitalize="none" error={err?.field('token')} />
          <Field label="New password" value={pw} onChangeText={setPw} secureTextEntry error={err?.field('password')} hint="At least 8 characters." />
          <Button kind="ghost" small title="Send the code again" onPress={() => setStep('ask')} />
        </> : null}
      </Screen>
    </>
  );
}
