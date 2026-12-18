import { useState } from 'react';
import { DateField, TimeField } from '../date-time-field';
import { Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useApp, useColors } from '@/lib/app-state';
import { fmtDate, fmtTime, fromInputs, plural, toDateInput, toTimeInput } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { EventFull, MenuItem, Plan } from '@/lib/types';
import { Banner, Between, Button, Card, Chip, Chips, ErrorState, Field, H3, IconButton, Loading, Row, Screen, Seg, Sheet, Small, Sticker, T, XS } from '../ui';
import type { TabProps } from './types';

const FOOD = [['snacks', 'Snacks', '🥟'], ['mains', 'Mains', '🍛'], ['desserts', 'Desserts', '🍮']] as const;
const DRINKS = [['mocktails', 'Mocktails', '🍹'], ['bar', 'Bar', '🍸'], ['hot', 'Hot drinks', '☕']] as const;
const FOOD_TAGS = [['veg', 'Veg'], ['jain', 'Jain'], ['vegan', 'Vegan'], ['nuts', 'Contains nuts']] as const;
const DRINK_TAGS = [['na', 'Non-alcoholic'], ['alc', 'Alcoholic'], ['vegan', 'Vegan']] as const;
const TAG_LABEL: Record<string, string> = Object.fromEntries([...FOOD_TAGS, ...DRINK_TAGS]);

/** Every planning tab reads the same /plan payload; one hook keeps them in step. */
function usePlan(eventId: number) {
  return useLoad(() => api<Plan>(`/events/${eventId}/plan`), [eventId]);
}

function PlanShell({ plan, children }: { plan: ReturnType<typeof usePlan>; children: (p: Plan) => React.ReactNode }) {
  if (!plan.data) return plan.error ? <ErrorState error={plan.error} onRetry={plan.reload} /> : <Loading />;
  return <>{children(plan.data)}</>;
}

/* ---------------- Schedule: place, time and run of show ---------------- */
export function ScheduleTab({ e, setEvent }: TabProps) {
  const plan = usePlan(e.id); const c = useColors();
  const { toast, handleError } = useApp();
  const [time, setTime] = useState(toTimeInput(new Date(e.starts_at)));
  const [title, setTitle] = useState('');
  const [titleErr, setTitleErr] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);

  async function addItem() {
    if (!title.trim()) { setTitleErr('Say what happens at that time.'); return; }
    const start = new Date(e.starts_at);
    const at = fromInputs(toDateInput(start), time);
    if (!at) { setTitleErr('Use a time like 21:30.'); return; }
    if (at.getTime() < start.getTime() - 6 * 3600e3) at.setDate(at.getDate() + 1); // after midnight belongs to the same night
    try {
      await api(`/events/${e.id}/schedule`, { body: { at: at.toISOString(), title: title.trim() } });
      toast(`${title.trim()} at ${fmtTime(at)}`, { type: 'success' }); setTitle(''); setTitleErr(null); plan.reload();
    } catch (x) { handleError(x); }
  }

  return <Screen>
    <PlanShell plan={plan}>{p => <>
      <Card>
        <Between><H3>Place & time</H3><Button small kind="secondary" title="✏️ Edit" onPress={() => setEdit(true)} /></Between>
        <T>📅 <T style={{ fontWeight: '700' }}>{fmtDate(p.place_time.starts_at)}</T></T>
        <Small muted>{fmtTime(p.place_time.starts_at)}{p.place_time.ends_at ? ' to ' + fmtTime(p.place_time.ends_at) : ''}</Small>
        <T>📍 <T style={{ fontWeight: '700' }}>{p.place_time.venue ? p.place_time.venue.name : 'Venue not decided yet'}</T></T>
        {p.place_time.venue?.area ? <Small muted>{p.place_time.venue.area}</Small> : <Small muted>{p.place_time.venue ? '' : 'Add it when you\'ve booked'}</Small>}
      </Card>
      <Card>
        <Between><H3>How the night unfolds</H3><Small muted>{plural(p.schedule.length, 'moment')}</Small></Between>
        {!p.schedule.length ? <Small muted>Nothing planned yet. Add the first moment below.</Small> : p.schedule.map(s => <Between key={s.id}>
          <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
            <Text style={{ width: 72, fontWeight: '800', fontSize: 13, color: c.brand }}>{fmtTime(s.at)}</Text>
            <View style={{ flex: 1 }}><T>{s.title}</T>{s.minutes || s.game_id ? <XS muted>{s.minutes ? s.minutes + ' min' : ''}{s.game_id ? ' · game' : ''}</XS> : null}</View>
          </View>
          <IconButton label={'Remove ' + s.title} icon="✕" onPress={async () => {
            try { await api(`/events/${e.id}/schedule/${s.id}`, { method: 'DELETE' }); plan.reload();
              toast(s.title + ' removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/schedule`, { body: { at: s.at, title: s.title, minutes: s.minutes, ...(s.game_id ? {} : {}) } }).then(plan.reload) });
            } catch (x) { handleError(x); }
          }} />
        </Between>)}
        <Row style={{ marginTop: 8 }}>
          <TimeField value={time} onChange={setTime} style={{ width: 128 }} />
          <Field value={title} onChangeText={v => { setTitle(v); setTitleErr(null); }} placeholder="e.g. Cake cutting" accessibilityLabel="What happens" style={{ flex: 1 }} onSubmitEditing={addItem} />
        </Row>
        {titleErr ? <Small style={{ color: '#FF7A7A' }}>⚠️ {titleErr}</Small> : null}
        <Button small title="＋ Add to schedule" onPress={addItem} />
        <XS faint>Games you add in the Games tab show up here too.</XS>
      </Card>
      <PlaceTimeSheet visible={edit} onClose={() => setEdit(false)} e={e} onSaved={x => { setEvent(x); plan.reload(); }} />
    </>}</PlanShell>
  </Screen>;
}

function PlaceTimeSheet({ visible, onClose, e, onSaved }: { visible: boolean; onClose: () => void; e: EventFull; onSaved: (e: EventFull) => void }) {
  const { toast, handleError } = useApp();
  const s = new Date(e.starts_at); const en = e.ends_at ? new Date(e.ends_at) : new Date(s.getTime() + 5 * 3600e3);
  const [date, setDate] = useState(toDateInput(s)); const [start, setStart] = useState(toTimeInput(s)); const [end, setEnd] = useState(toTimeInput(en));
  const [venue, setVenue] = useState(e.venue?.name ?? ''); const [area, setArea] = useState(e.venue?.area ?? '');
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  async function save() {
    const st = fromInputs(date, start); let fin = fromInputs(date, end || start);
    if (!st || !fin) { setErr('Pick a date (2026-12-31) and start time (19:30).'); return; }
    if (fin <= st) fin = new Date(fin.getTime() + 864e5); // ends after midnight
    setBusy(true);
    try {
      const shift = st.getTime() !== new Date(e.starts_at).getTime();
      const x = await api<EventFull>(`/events/${e.id}`, { method: 'PATCH', body: { starts_at: st.toISOString(), ends_at: fin.toISOString(), venue_name: venue.trim() || null, venue_area: area.trim() || null } });
      onSaved(x); onClose();
      toast(shift ? 'Saved. The schedule moved with the new start time.' : 'Saved', { type: 'success' });
    } catch (x) { handleError(x); } finally { setBusy(false); }
  }
  return <Sheet visible={visible} onClose={onClose} title="Place & time">
    <DateField label="Date" value={date} onChange={setDate} error={err} />
    <Row><TimeField label="Starts" value={start} onChange={setStart} style={{ flex: 1 }} /><TimeField label="Ends" value={end} onChange={setEnd} style={{ flex: 1 }} /></Row>
    <Field label="Venue" value={venue} onChangeText={setVenue} placeholder="Venue not decided yet" />
    <Field label="Area / address" value={area} onChangeText={setArea} />
    <Button title="Save" loading={busy} onPress={save} />
  </Sheet>;
}

/* ---------------- Food & drinks ---------------- */
export function MenuTab({ e }: TabProps) {
  const plan = usePlan(e.id);
  const { toast, handleError } = useApp();
  const [side, setSide] = useState<'food' | 'drinks'>('food');
  const [draft, setDraft] = useState<Record<string, { name: string; tags: string[] }>>({});
  const sections = side === 'food' ? FOOD : DRINKS;
  const tags = side === 'food' ? FOOD_TAGS : DRINK_TAGS;

  async function add(section: string) {
    const d = draft[section];
    if (!d?.name.trim()) { toast('Type a name first'); return; }
    try { await api(`/events/${e.id}/menu`, { body: { section, name: d.name.trim(), tags: d.tags } }); setDraft(x => ({ ...x, [section]: { name: '', tags: [] } })); plan.reload(); }
    catch (x) { handleError(x); }
  }
  async function remove(item: MenuItem) {
    try { await api(`/events/${e.id}/menu/${item.id}`, { method: 'DELETE' }); plan.reload();
      toast(item.name + ' removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/menu`, { body: { section: item.section, name: item.name, tags: item.tags } }).then(plan.reload) });
    } catch (x) { handleError(x); }
  }

  return <Screen>
    <Seg label="Menu" value={side} onChange={setSide} options={[['food', '🍛 Food menu'], ['drinks', '🍹 Drinks menu']]} />
    <PlanShell plan={plan}>{p => {
      const items = sections.flatMap(([k]) => p.menu[k] ?? []);
      return <>
        <Banner>{plural(items.length, side === 'food' ? 'dish' : 'drink', side === 'food' ? 'dishes' : 'drinks')} · {tags.map(([k, l]) => items.filter(i => i.tags.includes(k)).length + ' ' + l.toLowerCase()).join(' · ')}</Banner>
        {sections.map(([k, l, em]) => {
          const d = draft[k] ?? { name: '', tags: [] };
          return <Card key={k}>
            <H3>{em} {l} <Small faint>{(p.menu[k] ?? []).length}</Small></H3>
            {(p.menu[k] ?? []).length ? (p.menu[k] ?? []).map(it => <Between key={it.id}>
              <T style={{ flex: 1 }}>{it.name}</T>
              <Row gap={4}>{it.tags.map(t => <Sticker key={t} tone={t === 'alc' || t === 'nuts' ? 'sun' : 'line'} label={TAG_LABEL[t] ?? t} />)}</Row>
              <IconButton label={'Remove ' + it.name} icon="✕" onPress={() => remove(it)} />
            </Between>) : <Small muted>Nothing here yet.</Small>}
            <Row style={{ marginTop: 6 }}>
              <Field value={d.name} onChangeText={name => setDraft(x => ({ ...x, [k]: { ...d, name } }))} placeholder={'Add to ' + l.toLowerCase()} accessibilityLabel={'New ' + l + ' item'} style={{ flex: 1 }} onSubmitEditing={() => add(k)} />
              <Button small title="＋" accessibilityLabel={'Add item to ' + l} onPress={() => add(k)} />
            </Row>
            <Chips>{tags.map(([t, tl]) => <Chip key={t} label={tl} selected={d.tags.includes(t)} onPress={() => setDraft(x => ({ ...x, [k]: { ...d, tags: d.tags.includes(t) ? d.tags.filter(z => z !== t) : [...d.tags, t] } }))} />)}</Chips>
          </Card>;
        })}
      </>;
    }}</PlanShell>
  </Screen>;
}
