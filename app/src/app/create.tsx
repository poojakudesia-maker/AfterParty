import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fromInputs, toDateInput, toTimeInput, typeEmoji } from '@/lib/format';
import { radius } from '@/lib/theme';
import type { EventFull } from '@/lib/types';
import { Banner, Button, Chip, Chips, CoverArt, Field, H1, Header, Progress, Screen, Small, T } from '@/components/ui';

const TYPES = [['wedding', 'Wedding'], ['birthday', 'Birthday'], ['party', 'Party'], ['other', 'Something else']] as const;
const STEPS = ['What', 'Name', 'When', 'Where', 'Look'];

/** Five short steps. `client=1` (from the planner dashboard) makes a client event. */
export default function Create() {
  const { client } = useLocalSearchParams<{ client?: string }>();
  const { catalog, c, toast, handleError } = useApp(); const router = useRouter();
  const [step, setStep] = useState(0);
  const tomorrow = new Date(Date.now() + 864e5); tomorrow.setHours(19, 0, 0, 0);
  const [f, setF] = useState({ type: '', name: '', clientName: '', date: toDateInput(tomorrow), time: toTimeInput(tomorrow), venueQ: '', venue: null as null | { name: string; area: string | null }, noVenue: false, theme: null as string | null, hue: Math.floor(Math.random() * 360) });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }));
  const when = fromInputs(f.date, f.time);
  const matches = useMemo(() => {
    const q = f.venueQ.trim().toLowerCase();
    return q ? (catalog?.venues ?? []).filter(v => (v.name + ' ' + v.area).toLowerCase().includes(q)).slice(0, 5) : [];
  }, [f.venueQ, catalog]);

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0 && !f.type) e.type = 'Pick what kind of event this is.';
    if (s === 1 && f.name.trim().length < 3) e.name = f.name.trim() ? 'That name is a bit short. Use at least 3 characters.' : 'Give your event a name.';
    if (s === 1 && client && !f.clientName.trim()) e.client = 'Add the client\'s name.';
    if (s === 2 && !when) e.when = 'Use the format 2026-12-31 and 19:30.';
    if (s === 3 && !f.venue && !f.noVenue && !f.venueQ.trim()) e.venue = 'Pick a venue, type one, or choose "Not decided yet".';
    setErr(e);
    return !Object.keys(e).length;
  }

  async function next() {
    if (!validate(step)) return;
    if (step === 3 && !f.venue && f.venueQ.trim() && !f.noVenue) set({ venue: { name: f.venueQ.trim(), area: null } });
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const venue = f.noVenue ? null : f.venue ?? (f.venueQ.trim() ? { name: f.venueQ.trim(), area: null } : null);
      const e = await api<EventFull>('/events', { body: {
        type: f.type, name: f.name.trim(), starts_at: when!.toISOString(), venue_name: venue?.name ?? null, venue_area: venue?.area ?? null,
        theme: f.theme, cover: { h1: f.hue, h2: (f.hue + 50) % 360, emoji: typeEmoji[f.type] }, is_client: !!client, client_name: client ? f.clientName.trim() : null,
      } });
      toast('Event created 🎉', { type: 'success' });
      router.replace({ pathname: '/event/[id]', params: { id: String(e.id), tab: 'overview', fresh: '1' } });
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length) { setErr({ when: e.field('starts_at') ?? '', name: e.field('name') ?? '', type: e.field('type') ?? '' }); setStep(e.field('type') ? 0 : e.field('name') ? 1 : 2); }
      else handleError(e);
    } finally { setBusy(false); }
  }

  const dirty = !!(f.type || f.name);
  return (
    <>
      <Header title={client ? 'New client event' : 'New event'} sub={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}
        onBack={() => (step ? setStep(step - 1) : router.back())}
        right={dirty ? <Button kind="ghost" small title="Discard" onPress={() => router.back()} /> : undefined} />
      <Screen footer={<Button title={step === STEPS.length - 1 ? 'Create event' : 'Next'} loading={busy} onPress={next} />}>
        <Progress value={(step + 1) / STEPS.length} />
        {step === 0 ? <>
          <H1>What are we celebrating?</H1>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {TYPES.map(([id, l]) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: f.type === id }} onPress={() => { set({ type: id }); setErr({}); }}
              style={{ width: '47%', padding: 16, borderRadius: radius.lg, borderWidth: 2, borderColor: f.type === id ? c.brand : c.line, backgroundColor: f.type === id ? c.brandSoft : c.surface, gap: 6, minHeight: 96 }}>
              <Text style={{ fontSize: 30 }}>{typeEmoji[id]}</Text><T style={{ fontWeight: '700' }}>{l}</T>
            </Pressable>)}
          </View>
          {err.type ? <Banner tone="error">{err.type}</Banner> : null}
        </> : null}

        {step === 1 ? <>
          <H1>Name it</H1>
          <Field label="Event name" value={f.name} onChangeText={name => set({ name })} placeholder={f.type === 'wedding' ? 'Riya & Kabir\'s Wedding' : f.type === 'birthday' ? 'Aanya turns 25' : 'Diwali Night'} maxLength={80} error={err.name} autoFocus />
          {client ? <Field label="Client" value={f.clientName} onChangeText={clientName => set({ clientName })} placeholder="Mehta family" error={err.client} /> : null}
        </> : null}

        {step === 2 ? <>
          <H1>When is it?</H1>
          <Field label="Date" value={f.date} onChangeText={date => set({ date })} placeholder="2026-12-31" keyboardType="numbers-and-punctuation" error={err.when} />
          <Field label="Start time" value={f.time} onChangeText={time => set({ time })} placeholder="19:30" keyboardType="numbers-and-punctuation" />
          {when && when.getTime() < Date.now() ? <Banner tone="warn">That's in the past. Fine if you're making an album for an event that already happened.</Banner> : null}
        </> : null}

        {step === 3 ? <>
          <H1>Where?</H1>
          <Field label="Search venues" value={f.venue ? f.venue.name : f.venueQ} onChangeText={venueQ => set({ venueQ, venue: null, noVenue: false })} placeholder="The Leela, Udaipur" error={err.venue} />
          {matches.map(v => <Pressable key={v.name} accessibilityRole="button" onPress={() => set({ venue: v, venueQ: v.name })} style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.surface, minHeight: 44 }}>
            <T style={{ fontWeight: '700' }}>📍 {v.name}</T><Small muted>{v.area}</Small></Pressable>)}
          {f.venueQ.trim() && !matches.length && !f.venue ? <Banner action={<Button small title="Use it" onPress={() => set({ venue: { name: f.venueQ.trim(), area: null } })} />}>No match for "{f.venueQ.trim()}". Use what you typed?</Banner> : null}
          <Chip label="🤷 Venue not decided yet" selected={f.noVenue} onPress={() => set({ noVenue: !f.noVenue, venue: null, venueQ: '' })} />
        </> : null}

        {step === 4 ? <>
          <H1>Pick a vibe</H1>
          <T muted>Optional. It drives decor ideas later.</T>
          <Chips>{(catalog?.themes ?? []).map(t => <Chip key={t.id} label={t.emoji + ' ' + t.label} selected={f.theme === t.id} onPress={() => set({ theme: f.theme === t.id ? null : t.id })} />)}</Chips>
          <View style={{ borderRadius: radius.lg, overflow: 'hidden' }}><CoverArt cover={{ h1: f.hue, h2: (f.hue + 50) % 360, emoji: typeEmoji[f.type] }} height={150} /></View>
          <Button kind="secondary" small title="🎨 Shuffle cover colours" onPress={() => set({ hue: Math.floor(Math.random() * 360) })} />
          <Small faint>You can upload a cover photo from the event page.</Small>
        </> : null}
      </Screen>
    </>
  );
}
