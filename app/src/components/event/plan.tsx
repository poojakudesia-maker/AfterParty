import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { fmtDate, fmtTime, fromInputs, money, plural, toDateInput, toTimeInput } from '@/lib/format';
import { useLoad } from '@/lib/use-load';
import type { EventFull, Gift, MenuItem, Plan, Task } from '@/lib/types';
import { Avatar, Banner, Between, Button, Card, Chip, Chips, Empty, ErrorState, Field, H3, IconButton, Loading, Progress, Row, Screen, Seg, Sheet, Small, Sticker, T, XS } from '../ui';
import type { TabProps } from './types';

const FOOD = [['snacks', 'Snacks', '🥟'], ['mains', 'Mains', '🍛'], ['desserts', 'Desserts', '🍮']] as const;
const DRINKS = [['mocktails', 'Mocktails', '🍹'], ['bar', 'Bar', '🍸'], ['hot', 'Hot drinks', '☕']] as const;
const FOOD_TAGS = [['veg', 'Veg'], ['jain', 'Jain'], ['vegan', 'Vegan'], ['nuts', 'Contains nuts']] as const;
const DRINK_TAGS = [['na', 'Non-alcoholic'], ['alc', 'Alcoholic'], ['vegan', 'Vegan']] as const;
const TAG_LABEL: Record<string, string> = Object.fromEntries([...FOOD_TAGS, ...DRINK_TAGS]);
const PHASES = [['before', 'Before the party'], ['during', 'During the party'], ['after', 'After the party']] as const;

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
  const plan = usePlan(e.id);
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
            <Text style={{ width: 72, fontWeight: '800', fontSize: 13, color: '#FF6B3D' }}>{fmtTime(s.at)}</Text>
            <View style={{ flex: 1 }}><T>{s.title}</T>{s.minutes || s.game_id ? <XS muted>{s.minutes ? s.minutes + ' min' : ''}{s.game_id ? ' · game' : ''}</XS> : null}</View>
          </View>
          <IconButton label={'Remove ' + s.title} icon="✕" onPress={async () => {
            try { await api(`/events/${e.id}/schedule/${s.id}`, { method: 'DELETE' }); plan.reload();
              toast(s.title + ' removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/schedule`, { body: { at: s.at, title: s.title, minutes: s.minutes, ...(s.game_id ? {} : {}) } }).then(plan.reload) });
            } catch (x) { handleError(x); }
          }} />
        </Between>)}
        <Row style={{ marginTop: 8 }}>
          <Field value={time} onChangeText={setTime} accessibilityLabel="Time" placeholder="21:30" style={{ width: 92 }} keyboardType="numbers-and-punctuation" />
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
    <Field label="Date" value={date} onChangeText={setDate} placeholder="2026-12-31" error={err} />
    <Row><Field label="Starts" value={start} onChangeText={setStart} style={{ flex: 1 }} /><Field label="Ends" value={end} onChangeText={setEnd} style={{ flex: 1 }} /></Row>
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

/* ---------------- Games ---------------- */
export function GamesTab({ e, go }: TabProps) {
  const plan = usePlan(e.id);
  const { catalog, toast, handleError } = useApp();
  const [cat, setCat] = useState('icebreakers');
  return <Screen>
    <PlanShell plan={plan}>{p => {
      const onTl = new Map(p.schedule.filter(s => s.game_id).map(s => [s.game_id!, s]));
      return <>
        <Banner action={<Button small kind="secondary" title="Schedule" onPress={() => go('schedule')} />}>{onTl.size ? plural(onTl.size, 'game') + ' on your schedule.' : 'Add games and we\'ll slot them into your schedule.'}</Banner>
        <Chips scroll>{(catalog?.game_cats ?? []).map(gc => <Chip key={gc.id} label={gc.emoji + ' ' + gc.label} selected={cat === gc.id} onPress={() => setCat(gc.id)} />)}</Chips>
        {(catalog?.games[cat] ?? []).map(g => {
          const item = onTl.get(g.id);
          return <Card key={g.id}>
            <Between><H3 style={{ flex: 1 }}>{g.name}</H3><Sticker tone="line" label={g.mins + ' min'} /></Between>
            <Small muted>{g.text}</Small>
            {item ? <Button small kind="secondary" title={'✓ On the schedule at ' + fmtTime(item.at)} onPress={async () => { try { await api(`/events/${e.id}/schedule/${item.id}`, { method: 'DELETE' }); plan.reload(); } catch (x) { handleError(x); } }} />
              : <Button small title="＋ Add to schedule" onPress={async () => {
                try { const s = await api<{ at: string }>(`/events/${e.id}/schedule`, { body: { game_id: g.id } }); toast(g.name + ' added at ' + fmtTime(s.at), { type: 'success' }); plan.reload(); }
                catch (x) { handleError(x); }
              }} />}
          </Card>;
        })}
      </>;
    }}</PlanShell>
  </Screen>;
}

/* ---------------- Gifts ---------------- */
export function GiftsTab({ e }: TabProps) {
  const plan = usePlan(e.id);
  const { toast, handleError } = useApp();
  const [r, setR] = useState({ name: '', qty: String(Math.max(10, e.guest_count ?? 0)), cost: '' });
  const [v, setV] = useState({ from: '', item: '' });
  const [rErr, setRErr] = useState(false); const [vErr, setVErr] = useState(false);

  const del = async (g: Gift) => {
    try { await api(`/events/${e.id}/gifts/${g.id}`, { method: 'DELETE' }); plan.reload();
      toast('Removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/gifts`, { body: { kind: g.kind, name: g.name, qty: g.qty, cost: g.cost, from_name: g.from_name } }).then(plan.reload) });
    } catch (x) { handleError(x); }
  };
  return <Screen>
    <PlanShell plan={plan}>{p => {
      const owed = p.gifts.received.filter(g => !g.thanked).length;
      return <>
        <Card>
          <Between><H3>🎁 Return gifts</H3><Small muted>Budget {money(p.gifts.budget)}</Small></Between>
          {p.gifts.returns.length ? p.gifts.returns.map(g => <Between key={g.id}>
            <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }}>{g.name}</T><XS muted>{g.qty} × {money(g.cost ?? 0)} = {money((g.qty ?? 0) * (g.cost ?? 0))}</XS></View>
            <IconButton label={'Remove ' + g.name} icon="✕" onPress={() => del(g)} />
          </Between>) : <Small muted>No return gifts yet.</Small>}
          <Row><Field value={r.name} onChangeText={name => setR({ ...r, name })} placeholder="e.g. Scented candle" accessibilityLabel="Return gift" style={{ flex: 1 }} />
            <Field value={r.qty} onChangeText={qty => setR({ ...r, qty })} placeholder="Qty" accessibilityLabel="Quantity" keyboardType="number-pad" style={{ width: 70 }} />
            <Field value={r.cost} onChangeText={cost => setR({ ...r, cost })} placeholder="₹ each" accessibilityLabel="Cost each in rupees" keyboardType="number-pad" style={{ width: 84 }} /></Row>
          {rErr ? <Small style={{ color: '#FF7A7A' }}>⚠️ Add a name, quantity and cost.</Small> : null}
          <Button small title="＋ Add return gift" onPress={async () => {
            const qty = parseInt(r.qty, 10), cost = parseInt(r.cost, 10);
            if (!r.name.trim() || !(qty > 0) || !(cost >= 0)) { setRErr(true); return; }
            setRErr(false);
            try { await api(`/events/${e.id}/gifts`, { body: { kind: 'return', name: r.name.trim(), qty, cost } }); setR({ ...r, name: '', cost: '' }); plan.reload(); toast('Return gift added', { type: 'success' }); } catch (x) { handleError(x); }
          }} />
        </Card>
        <Card>
          <Between><H3>💌 Gifts received</H3>{owed ? <Sticker label={owed + ' thank-you' + (owed > 1 ? 's' : '') + ' to send'} /> : p.gifts.received.length ? <Sticker tone="mint" label="All thanked" /> : null}</Between>
          {p.gifts.received.length ? p.gifts.received.map(g => <Row key={g.id}>
            <Check on={g.thanked} label={'Thank-you sent to ' + g.from_name} onPress={async () => { try { await api(`/events/${e.id}/gifts/${g.id}`, { method: 'PATCH', body: { thanked: !g.thanked } }); plan.reload(); } catch (x) { handleError(x); } }} />
            <View style={{ flex: 1 }}><T style={{ fontWeight: '700', textDecorationLine: g.thanked ? 'line-through' : 'none' }}>{g.name}</T><XS muted>From {g.from_name} · {g.thanked ? 'thank-you sent' : 'thank-you not sent yet'}</XS></View>
            <IconButton label={'Remove ' + g.name} icon="✕" onPress={() => del(g)} />
          </Row>) : <Small muted>Keep track of who gave what, so thank-yous are easy.</Small>}
          <Row><Field value={v.from} onChangeText={from => setV({ ...v, from })} placeholder="From" accessibilityLabel="Gift from" style={{ flex: 1 }} /><Field value={v.item} onChangeText={item => setV({ ...v, item })} placeholder="Gift" accessibilityLabel="Gift" style={{ flex: 1 }} /></Row>
          {vErr ? <Small style={{ color: '#FF7A7A' }}>⚠️ Add who it's from and what it is.</Small> : null}
          <Button small kind="secondary" title="＋ Log a gift" onPress={async () => {
            if (!v.from.trim() || !v.item.trim()) { setVErr(true); return; }
            setVErr(false);
            try { await api(`/events/${e.id}/gifts`, { body: { kind: 'received', name: v.item.trim(), from_name: v.from.trim() } }); setV({ from: '', item: '' }); plan.reload(); toast('Gift logged', { type: 'success' }); } catch (x) { handleError(x); }
          }} />
        </Card>
      </>;
    }}</PlanShell>
  </Screen>;
}

/* ---------------- Decor ---------------- */
export function DecorTab({ e, setEvent }: TabProps) {
  const { catalog, toast, handleError, me } = useApp();
  const setTheme = async (theme: string) => { try { setEvent(await api<EventFull>(`/events/${e.id}`, { method: 'PATCH', body: { theme } })); } catch (x) { handleError(x); } };
  const themes = catalog?.themes ?? [];
  if (!e.theme) return <Screen><Card tone="sun" style={{ alignItems: 'center' }}>
    <Text style={{ fontSize: 40 }}>🎨</Text><H3>Pick a theme to see decor ideas</H3><Small muted>We'll suggest colours, setups and photo spots that match.</Small>
    <Chips>{themes.map(t => <Chip key={t.id} label={t.emoji + ' ' + t.label} onPress={() => setTheme(t.id)} />)}</Chips>
  </Card></Screen>;
  return <Screen>
    <Chips scroll>{themes.map(t => <Chip key={t.id} label={t.emoji + ' ' + t.label} selected={e.theme === t.id} onPress={() => setTheme(t.id)} />)}</Chips>
    {(catalog?.decor[e.theme] ?? []).map(d => <Card key={d.title}>
      <Between><H3 style={{ flex: 1 }}>{d.title}</H3><Row gap={4} >{d.sw.map(s => <View key={s} accessibilityLabel={'Colour ' + s} style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: s, borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)' }} />)}</Row></Between>
      <Small muted>{d.text}</Small>
      <Button small kind="ghost" title="＋ Add to to-dos" onPress={async () => {
        try { await api(`/events/${e.id}/tasks`, { body: { title: 'Decor: ' + d.title, phase: 'before', assignee: me?.name.split(' ')[0], due_at: new Date(new Date(e.starts_at).getTime() - 864e5).toISOString() } }); toast('Added to your to-dos', { type: 'success' }); }
        catch (x) { handleError(x); }
      }} />
    </Card>)}
  </Screen>;
}

/* ---------------- To-dos ---------------- */
export function PrepTab({ e }: TabProps) {
  const plan = usePlan(e.id);
  const { me, toast, handleError } = useApp();
  const [open, setOpen] = useState(false);
  const [t, setT] = useState({ title: '', phase: 'before' as Task['phase'], assignee: '', date: '', time: '18:00' });
  const [err, setErr] = useState<string | null>(null);

  const toggle = async (task: Task) => { try { await api(`/events/${e.id}/tasks/${task.id}`, { method: 'PATCH', body: { done: !task.done } }); plan.reload(); } catch (x) { handleError(x); } };
  async function save() {
    if (!t.title.trim()) { setErr('Give the to-do a name.'); return; }
    const due = fromInputs(t.date, t.time);
    try { await api(`/events/${e.id}/tasks`, { body: { title: t.title.trim(), phase: t.phase, assignee: t.assignee.trim() || null, due_at: due?.toISOString() ?? null } }); setOpen(false); plan.reload(); toast('To-do added', { type: 'success' }); }
    catch (x) { handleError(x); }
  }
  return <Screen footer={<Button kind="secondary" title="＋ Add a to-do" onPress={() => { setT({ title: '', phase: 'before', assignee: me?.name.split(' ')[0] ?? '', date: toDateInput(new Date(Date.now() + 2 * 864e5)), time: '18:00' }); setErr(null); setOpen(true); }} />}>
    <PlanShell plan={plan}>{p => {
      const done = p.tasks.filter(x => x.done).length; const overdue = p.tasks.filter(x => x.overdue).length;
      return <>
        <Card><Between><T style={{ fontWeight: '700' }}>{done} of {p.tasks.length} done</T>{overdue ? <Sticker tone="hot" label={overdue + ' overdue'} /> : null}</Between><Progress value={done / Math.max(1, p.tasks.length)} /></Card>
        {PHASES.map(([k, l]) => {
          const items = p.tasks.filter(x => x.phase === k);
          return <Card key={k}><H3>{l}</H3>{items.length ? items.map(task => <Row key={task.id} style={{ alignItems: 'flex-start', opacity: task.done ? 0.6 : 1 }}>
            <Check on={task.done} label={(task.done ? 'Mark not done: ' : 'Mark done: ') + task.title} onPress={() => toggle(task)} />
            <View style={{ flex: 1, gap: 2 }}>
              <T style={{ fontWeight: '700', textDecorationLine: task.done ? 'line-through' : 'none' }}>{task.title}</T>
              <Row gap={6}>{task.assignee ? <><Avatar name={task.assignee} size={18} /><XS muted>{task.assignee}</XS></> : null}
                <XS muted style={task.overdue ? { color: '#FF7A7A', fontWeight: '800' } : undefined}>{task.due_at ? (task.overdue ? 'Overdue · was due ' + fmtDate(task.due_at) : 'Due ' + fmtDate(task.due_at) + ', ' + fmtTime(task.due_at)) : 'No due date'}</XS></Row>
            </View>
          </Row>) : <Small muted>Nothing yet.</Small>}</Card>;
        })}
        {!p.tasks.length ? <Empty emoji="✅" title="No to-dos" /> : null}
      </>;
    }}</PlanShell>
    <Sheet visible={open} onClose={() => setOpen(false)} title="New to-do">
      <Field label="What needs doing?" value={t.title} onChangeText={title => { setT({ ...t, title }); setErr(null); }} placeholder="e.g. Pick up the cake" error={err} autoFocus />
      <Seg label="When" value={t.phase} onChange={phase => setT({ ...t, phase })} options={[['before', 'Before'], ['during', 'During'], ['after', 'After']]} />
      <Field label="Assignee" value={t.assignee} onChangeText={assignee => setT({ ...t, assignee })} />
      <Row><Field label="Due date" value={t.date} onChangeText={date => setT({ ...t, date })} style={{ flex: 1 }} /><Field label="Time" value={t.time} onChangeText={time => setT({ ...t, time })} style={{ width: 92 }} /></Row>
      <Button title="Add to-do" onPress={save} />
    </Sheet>
  </Screen>;
}

function Check({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const { c } = useApp();
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} hitSlop={8}
    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 24, height: 24, borderRadius: 8, borderWidth: 2, borderColor: on ? c.mint : c.line, backgroundColor: on ? c.mint : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Text style={{ color: '#04140C', fontWeight: '900' }}>✓</Text> : null}
    </View>
  </Pressable>;
}
