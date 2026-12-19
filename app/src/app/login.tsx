import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { safeNext } from '@/lib/nav';
import type { Me } from '@/lib/types';
import { Banner, Button, Field, H1, Header, Screen, Seg, T } from '@/components/ui';

/** Log in or create an account. `next` returns the person to where they were (e.g. an invite). */
export default function Login() {
  const params = useLocalSearchParams<{ mode?: string; next?: string }>();
  const { signIn, setMe, me, toast } = useApp(); const router = useRouter();
  const upgrading = !!me?.is_guest;
  const [mode, setMode] = useState<'login' | 'register'>(params.mode === 'register' ? 'register' : 'login');
  const [name, setName] = useState(me?.is_guest ? me.name : ''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState<ApiError | null>(null); const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<Record<string, string>>({});

  async function submit() {
    const e: Record<string, string> = {};
    if (mode === 'register' && name.trim().length < 2) e.name = 'Tell us your name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email, like riya@gmail.com.';
    if (mode === 'register' ? password.length < 8 : !password) e.password = mode === 'register' ? 'Use at least 8 characters.' : 'Enter your password.';
    setLocal(e); setErr(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      if (mode === 'register' && upgrading) {
        // Same person as the guest who RSVP'd: add email + password to that login, so the RSVP and album stay.
        const res = await api<{ user: Me }>('/auth/upgrade', { body: { name, email, password } });
        setMe(res.user);
        toast('Account created 🎉', { type: 'success' });
      } else {
        const res = await api<{ token: string; user: Me }>('/auth/' + mode, { body: mode === 'register' ? { name, email, password } : { email, password } });
        await signIn(res.token, res.user);
        toast(mode === 'register' ? 'Welcome to PhotoDump 🎉' : 'Welcome back, ' + res.user.name.split(' ')[0], { type: 'success' });
      }
      const next = safeNext(params.next);
      // Back to the screen they came from (the invite) instead of stacking a second copy of it.
      if (next) router.dismissTo(next as never); else router.replace('/home');
    } catch (x) {
      if (x instanceof ApiError) setErr(x); else toast('Something went wrong.', { type: 'error' });
    } finally { setBusy(false); }
  }

  const fe = (k: string) => local[k] ?? err?.field(k);
  return (
    <>
      <Header title="" />
      <Screen footer={<Button title={mode === 'login' ? 'Log in' : 'Create account'} loading={busy} onPress={submit} />}>
        <H1>{mode === 'login' ? 'Welcome back' : 'Make your account'}</H1>
        <T muted>{mode === 'login' ? 'Log in to see your events and albums.' : upgrading ? 'Add an email and password to upload photos. Your RSVP stays as it is.' : 'It takes 20 seconds. You\'ll use it to host or join events.'}</T>
        {params.next?.startsWith('/join/') ? <Banner>💌 You'll go straight back to the invite after this.</Banner> : null}
        <Seg label="Account" value={mode} onChange={m => { setMode(m); setErr(null); setLocal({}); }} options={[['login', 'Log in'], ['register', 'Sign up']]} />
        {err && !Object.keys(err.errors).length ? <Banner tone={err.offline ? 'warn' : 'error'}>{err.message}</Banner> : null}
        {mode === 'register' ? <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={fe('name')} /> : null}
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={fe('email')} />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} textContentType={mode === 'login' ? 'password' : 'newPassword'} error={fe('password')} onSubmitEditing={submit} returnKeyType="go" hint={mode === 'register' ? 'At least 8 characters.' : undefined} />
        {mode === 'login' ? <Button kind="ghost" small title="Forgot password?" onPress={() => router.push({ pathname: '/forgot', params: { email } })} /> : null}
        {mode === 'register' ? <Button kind="ghost" small title="By signing up you agree to our terms and privacy policy" onPress={() => router.push('/terms')} /> : null}
      </Screen>
    </>
  );
}
