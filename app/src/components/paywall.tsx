import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { money } from '@/lib/format';
import { radius } from '@/lib/theme';
import { Banner, Button, Chip, Chips, H2, Row, Sheet, Small, Sticker, T, XS } from './ui';

const REASONS: Record<string, string> = {
  guests: 'Free events take up to 50 guests.',
  uploads: 'Free events take up to 30 photos per guest.',
  originals: 'Original-quality downloads come with a pass.',
  watermark: 'Remove the watermark from your reel.',
  planner: 'Planner Pro keeps client events editable.',
  upgrade: 'Unlock everything for this event.',
};

type Order = { order_id: string; provider: 'fake' | 'razorpay'; checkout_url: string; amount_paise: number };

/** One paywall for every locked feature. Razorpay opens its hosted checkout; the fake provider lets you pick the outcome. */
export function PaywallSheet() {
  const { paywall, closePaywall, catalog, c, toast, refreshMe } = useApp();
  const [plan, setPlan] = useState<'party' | 'wedding' | 'planner'>('wedding');
  const [step, setStep] = useState<'plans' | 'method' | 'paying' | 'pending' | 'failed' | 'done'>('plans');
  const [order, setOrder] = useState<Order | null>(null);
  const [method, setMethod] = useState<'upi' | 'card'>('upi');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (paywall) { setStep('plans'); setOrder(null); setPlan(paywall.reason === 'planner' ? 'planner' : 'wedding'); }
  }, [paywall]);

  if (!paywall) return null;
  const plans = (catalog?.plans ?? []).filter(p => (paywall.reason === 'planner' ? p.id === 'planner' : paywall.eventId ? p.id !== 'planner' : true));
  const chosen = plans.find(p => p.id === plan) ?? plans[0];

  async function startOrder() {
    setStep('paying');
    try {
      const o = await api<Order>('/payments/order', { body: { product: chosen.id, event_id: chosen.id === 'planner' ? undefined : paywall!.eventId, web: Platform.OS === 'web' || undefined } });
      setOrder(o);
      if (o.provider === 'razorpay') {
        const r = await WebBrowser.openAuthSessionAsync(o.checkout_url, Platform.OS === 'web' ? location.origin + '/pay-done' : 'afterparty://pay');
        const status = r.type === 'success' ? new URL(r.url).searchParams.get('status') : 'cancelled';
        if (status === 'paid') await success();
        else if (status === 'failed') { setMsg('Payment didn\'t go through. You weren\'t charged.'); setStep('failed'); }
        else { setStep('plans'); toast('Payment cancelled. Your event stays on Free.'); }
      } else setStep('method');
    } catch (e) { setMsg(e instanceof ApiError ? e.message : 'Couldn\'t start payment.'); setStep('failed'); }
  }

  async function verify(simulate: 'success' | 'fail' | 'pending') {
    if (!order) return;
    setStep('paying');
    try {
      const r = await api<{ status: string; message?: string }>('/payments/verify', { body: { order_id: order.order_id, simulate } });
      if (r.status === 'pending') { setStep('pending'); setTimeout(() => verify('success'), 7000); return; }
      await success();
    } catch (e) { setMsg(e instanceof ApiError ? e.message : 'Payment failed.'); setStep('failed'); }
  }

  async function success() {
    setStep('done');
    await refreshMe().catch(() => {});
    toast(chosen.name + ' unlocked 🎉', { type: 'success' });
    paywall?.onSuccess?.();
  }

  return (
    <Sheet visible onClose={closePaywall} title={step === 'done' ? 'You\'re all set' : 'Unlock more'}>
      {step === 'plans' ? <>
        <Banner>{paywall.message || REASONS[paywall.reason] || REASONS.upgrade}</Banner>
        {plans.map(p => <Pressable key={p.id} accessibilityRole="radio" accessibilityState={{ checked: plan === p.id }} onPress={() => setPlan(p.id)}
          style={{ borderWidth: 2, borderColor: plan === p.id ? c.brand : c.line, borderRadius: radius.lg, padding: 14, gap: 4, backgroundColor: c.surface }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row><Text style={{ fontSize: 24 }}>{p.emoji}</Text><H2 style={{ fontSize: 18 }}>{p.name}</H2>{p.popular ? <Sticker label="Popular" tilt /> : null}</Row>
            <View style={{ alignItems: 'flex-end' }}><T style={{ fontWeight: '800' }}>{money(p.price)}</T><XS muted>{p.per}</XS></View>
          </Row>
          {p.features.map(f => <Small key={f} muted>✓ {f}</Small>)}
        </Pressable>)}
        <Button title={'Continue · ' + money(chosen?.price ?? 0)} onPress={startOrder} />
        <Button kind="ghost" title="Not now" onPress={closePaywall} />
      </> : null}

      {step === 'method' ? <>
        <T muted>Test mode: no real money moves. Pick a method and an outcome.</T>
        <Chips><Chip label="UPI" selected={method === 'upi'} onPress={() => setMethod('upi')} /><Chip label="Card" selected={method === 'card'} onPress={() => setMethod('card')} /></Chips>
        <Button title={'Pay ' + money((order?.amount_paise ?? 0) / 100) + ' with ' + (method === 'upi' ? 'UPI' : 'card')} onPress={() => verify('success')} />
        <Row><Button small kind="secondary" title="Simulate failure" onPress={() => verify('fail')} style={{ flex: 1 }} /><Button small kind="secondary" title="Simulate pending" onPress={() => verify('pending')} style={{ flex: 1 }} /></Row>
        <Button kind="ghost" title="Cancel" onPress={() => { setStep('plans'); toast('Payment cancelled. Your event stays on Free.'); }} />
      </> : null}

      {step === 'paying' ? <Button title="Processing…" loading onPress={() => {}} /> : null}
      {step === 'pending' ? <Banner tone="warn">Waiting for your bank to confirm. This usually takes a few seconds. You can close this; we'll finish in the background.</Banner> : null}
      {step === 'failed' ? <>
        <Banner tone="error">{msg}</Banner>
        <Button title="Try again" onPress={() => (order?.provider === 'fake' ? setStep('method') : startOrder())} />
        <Button kind="ghost" title="Use another method" onPress={() => setStep(order?.provider === 'fake' ? 'method' : 'plans')} />
      </> : null}
      {step === 'done' ? <>
        <View style={{ alignItems: 'center', gap: 8, padding: 12 }}><Text style={{ fontSize: 56 }}>🎉</Text><H2 center>{chosen?.name} is active</H2><T muted center>Everything it includes is unlocked now.</T></View>
        <Button title="Done" onPress={closePaywall} />
      </> : null}
    </Sheet>
  );
}
