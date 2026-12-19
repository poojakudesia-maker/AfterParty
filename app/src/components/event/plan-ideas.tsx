import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { api, ApiError, appendFile, upload } from '@/lib/api';
import { useApp, useColors } from '@/lib/app-state';
import { shareCardImage, shareImageUrl } from '@/lib/capture';
import { fmtDate, fmtTime, fromInputs, moneyIn, plural, toDateInput } from '@/lib/format';
import { useFrame } from '@/lib/frame';
import { useLoad } from '@/lib/use-load';
import type { Audience, CustomGame, Currency, DecorIdea, DecorPhoto, GameIdea, Gift, GiftIdea, Plan, Task } from '@/lib/types';
import { DecorArt } from '../decor-art';
import { DateField, TimeField } from '../date-time-field';
import type { ViewRef } from '../invite-card';
import { Avatar, Banner, Between, Button, Card, Chip, Chips, Empty, ErrorState, Field, H3, IconButton, Loading, Progress, Row, Screen, Seg, Sheet, Small, Sticker, T, XS } from '../ui';
import type { TabProps } from './types';

const PHASES = [['before', 'Before the party'], ['during', 'During the party'], ['after', 'After the party']] as const;
const fits = (it: { types?: string[] }, type: string) => !it.types || it.types.includes(type);

function usePlan(eventId: number) {
  return useLoad(() => api<Plan>(`/events/${eventId}/plan`), [eventId]);
}
function PlanShell({ plan, children }: { plan: ReturnType<typeof usePlan>; children: (p: Plan) => React.ReactNode }) {
  if (!plan.data) return plan.error ? <ErrorState error={plan.error} onRetry={plan.reload} /> : <Loading />;
  return <>{children(plan.data)}</>;
}
/** Opens a link in the in-app browser, or a new tab on the web. */
async function openLink(url: string) {
  if (Platform.OS === 'web') { window.open(url, '_blank', 'noopener'); return; }
  try { await WebBrowser.openBrowserAsync(url); } catch { await Linking.openURL(url); }
}

/* ======================= Games ======================= */
export function GamesTab({ e, go }: TabProps) {
  const c = useColors();
  const plan = usePlan(e.id);
  const { catalog, toast, handleError } = useApp();
  const [cat, setCat] = useState('all');
  const [how, setHow] = useState<GameIdea | null>(null);
  const [edit, setEdit] = useState<Partial<CustomGame> | null>(null);

  async function setAudience(audience: Audience) {
    try { plan.setData(await api<Plan>(`/events/${e.id}/plan/settings`, { method: 'PATCH', body: { audience } })); } catch (x) { handleError(x); }
  }
  async function schedule(gameId: string, name: string) {
    try { const s = await api<{ at: string }>(`/events/${e.id}/schedule`, { body: { game_id: gameId } }); toast(name + ' added at ' + fmtTime(s.at), { type: 'success' }); plan.reload(); }
    catch (x) { handleError(x); }
  }
  async function unschedule(itemId: number) {
    try { await api(`/events/${e.id}/schedule/${itemId}`, { method: 'DELETE' }); plan.reload(); } catch (x) { handleError(x); }
  }
  async function removeGame(g: CustomGame) {
    try {
      await api(`/events/${e.id}/games/${g.id}`, { method: 'DELETE' }); plan.reload();
      toast(g.name + ' removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/games`, { body: { name: g.name, details: g.details, link: g.link, mins: g.mins } }).then(plan.reload) });
    } catch (x) { handleError(x); }
  }

  return <Screen>
    <PlanShell plan={plan}>{p => {
      const aud = p.settings.audience;
      const onTl = new Map(p.schedule.filter(s => s.game_id).map(s => [s.game_id!, s]));
      const games = (catalog?.games ?? []).filter(g => g.for.includes(aud) && fits(g, p.settings.type));
      const cats = (catalog?.game_cats ?? []).filter(c => games.some(g => g.cat === c.id));
      const shown = cat === 'all' ? games : cat === 'mine' ? [] : games.filter(g => g.cat === cat);
      const audLabel = catalog?.audiences.find(a => a.id === aud)?.label.toLowerCase() ?? aud;
      const SchedBtn = ({ id, name }: { id: string; name: string }) => {
        const item = onTl.get(id);
        return item ? <Button small kind="secondary" title={'✓ On the schedule at ' + fmtTime(item.at)} onPress={() => unschedule(item.id)} />
          : <Button small title="＋ Add to schedule" onPress={() => schedule(id, name)} />;
      };
      return <>
        <Banner action={<Button small kind="secondary" title="Schedule" onPress={() => go('schedule')} />}>{onTl.size ? plural(onTl.size, 'game') + ' on your schedule.' : 'Add games and we\'ll slot them into your schedule.'}</Banner>
        <Card>
          <Small muted>Games for</Small>
          <Chips>{(catalog?.audiences ?? []).map(a => <Chip key={a.id} label={a.emoji + ' ' + a.label} selected={aud === a.id} onPress={() => setAudience(a.id)} />)}</Chips>
          {!p.settings.audience_picked ? <XS muted>We guessed {audLabel} from your event{p.settings.type === 'birthday' && /\d/.test(e.name) ? '\'s name' : ' type'}. Tap to change.</XS> : null}
        </Card>
        <Chips scroll>
          <Chip label="✨ All" selected={cat === 'all'} onPress={() => setCat('all')} />
          {cats.map(gc => <Chip key={gc.id} label={gc.emoji + ' ' + gc.label} selected={cat === gc.id} onPress={() => setCat(gc.id)} />)}
          <Chip label={'⭐ Your games' + (p.custom_games.length ? ' · ' + p.custom_games.length : '')} selected={cat === 'mine'} onPress={() => setCat('mine')} />
        </Chips>

        {cat === 'all' || cat === 'mine' ? <Card tone={cat === 'mine' ? undefined : 'sun'}>
          <Between><H3>⭐ Your own games</H3><Button small kind="secondary" title="＋ Add" onPress={() => setEdit({ mins: 15 })} /></Between>
          {p.custom_games.length ? p.custom_games.map(g => <View key={g.id} style={{ gap: 6, paddingTop: 6 }}>
            <Between><T style={{ fontWeight: '800', flex: 1 }}>{g.name}</T><Sticker tone="line" label={g.mins + ' min'} /></Between>
            {g.details ? <Small muted numberOfLines={cat === 'mine' ? undefined : 3}>{g.details}</Small> : null}
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              {g.link ? <Button small kind="ghost" title="🔗 How to play" onPress={() => openLink(g.link!)} /> : null}
              <Button small kind="ghost" title="✏️ Edit" onPress={() => setEdit(g)} />
              <IconButton label={'Remove ' + g.name} icon="🗑️" onPress={() => removeGame(g)} />
            </Row>
            <SchedBtn id={g.game_id} name={g.name} />
          </View>) : <Small muted>Got a family favourite? Add it with a note on how to play and a link to a video, so you have it handy on the day.</Small>}
        </Card> : null}

        {shown.map(g => <Card key={g.id} onPress={() => setHow(g)} accessibilityLabel={'How to play ' + g.name}>
          <Between><H3 style={{ flex: 1 }}>{g.name}</H3><Sticker tone="line" label={g.mins + ' min'} /></Between>
          <Small muted>{g.text}</Small>
          {g.need ? <XS muted>🧺 You'll need: {g.need}</XS> : null}
          <Row gap={8}><Button small kind="secondary" title="📖 How to play" onPress={() => setHow(g)} style={{ flex: 1 }} /><View style={{ flex: 1.4 }}><SchedBtn id={g.id} name={g.name} /></View></Row>
        </Card>)}
        {cat !== 'mine' && !shown.length ? <Empty emoji="🎲" title="No games here" text="Try another group or category, or add your own." /> : null}

        <Sheet visible={!!how} onClose={() => setHow(null)} title={how?.name ?? ''}>
          {how ? <>
            <Row gap={6}><Sticker tone="line" label={how.mins + ' min'} />{how.for.map(a => <Sticker key={a} tone="ghost" label={catalog?.audiences.find(x => x.id === a)?.label ?? a} />)}</Row>
            <T>{how.text}</T>
            {how.need ? <Card tone="sun"><Small>🧺 <Text style={{ fontWeight: '800' }}>You'll need:</Text> {how.need}</Small></Card> : null}
            <H3>How to play</H3>
            {how.how.map((step, i) => <Row key={i} style={{ alignItems: 'flex-start' }} gap={10}>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: c.brandSoft }}><Text style={{ fontWeight: '900', color: c.brand }}>{i + 1}</Text></View>
              <T style={{ flex: 1 }}>{step}</T>
            </Row>)}
            <Button kind="ghost" title="▶️ Watch how it's played" onPress={() => openLink('https://www.youtube.com/results?search_query=' + encodeURIComponent(how.name + ' party game how to play'))} />
            <SchedBtn id={how.id} name={how.name} />
          </> : null}
        </Sheet>
        <GameSheet e={e.id} value={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); plan.reload(); setCat('mine'); }} />
      </>;
    }}</PlanShell>
  </Screen>;
}

function GameSheet({ e, value, onClose, onSaved }: { e: number; value: Partial<CustomGame> | null; onClose: () => void; onSaved: () => void }) {
  const { toast, handleError } = useApp();
  const [f, setF] = useState({ name: '', details: '', link: '', mins: '15' });
  const [err, setErr] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (value) { setF({ name: value.name ?? '', details: value.details ?? '', link: value.link ?? '', mins: String(value.mins ?? 15) }); setErr({}); } }, [value]);
  async function save() {
    if (!f.name.trim()) { setErr({ name: 'Give the game a name.' }); return; }
    setSaving(true);
    try {
      const body = { name: f.name.trim(), details: f.details.trim() || null, link: f.link.trim() || null, mins: parseInt(f.mins, 10) || 15 };
      if (value?.id) await api(`/events/${e}/games/${value.id}`, { method: 'PATCH', body }); else await api(`/events/${e}/games`, { body });
      toast(value?.id ? 'Game updated' : 'Game added', { type: 'success' }); onSaved();
    } catch (x) {
      if (x instanceof ApiError && (x.field('link') || x.field('name'))) setErr({ link: x.field('link') ?? '', name: x.field('name') ?? '' }); else handleError(x);
    } finally { setSaving(false); }
  }
  return <Sheet visible={!!value} onClose={onClose} title={value?.id ? 'Edit game' : 'Add your own game'}>
    <Field label="Game name" value={f.name} onChangeText={name => setF({ ...f, name })} placeholder="e.g. Dumb charades" error={err.name || null} />
    <Field label="How to play" value={f.details} onChangeText={details => setF({ ...f, details })} placeholder="Rules, teams, what you need…" multiline />
    <Field label="Link (optional)" value={f.link} onChangeText={link => setF({ ...f, link })} placeholder="Paste a YouTube or web link" autoCapitalize="none" keyboardType="url" error={err.link || null} hint="Handy for a video that shows how it's played." />
    <Field label="Minutes" value={f.mins} onChangeText={mins => setF({ ...f, mins: mins.replace(/\D/g, '') })} keyboardType="number-pad" style={{ width: 120 }} />
    <Button title={value?.id ? 'Save changes' : 'Add game'} loading={saving} onPress={save} />
  </Sheet>;
}

/* ======================= Gifts ======================= */
function amazonUrl(cur: Currency, q: string, budget: number | null) {
  const u = new URL('https://' + cur.amazon + '/s');
  u.searchParams.set('k', q);
  // Amazon's price filter counts in the smallest unit (paise, cents).
  if (budget) u.searchParams.set('rh', 'p_36:1-' + Math.round(budget * 100));
  // Later: an Amazon Associates tag here turns these into affiliate links.
  const tag = process.env.EXPO_PUBLIC_AMAZON_TAG;
  if (tag) u.searchParams.set('tag', tag);
  return u.toString();
}

export function GiftsTab({ e }: TabProps) {
  const plan = usePlan(e.id);
  const { catalog, toast, handleError } = useApp();
  const [r, setR] = useState({ name: '', qty: String(Math.max(10, e.guest_count ?? 0)), cost: '' });
  const [v, setV] = useState({ from: '', item: '' });
  const [rErr, setRErr] = useState(false); const [vErr, setVErr] = useState(false);
  const [budget, setBudget] = useState<string | null>(null);
  const [budgetErr, setBudgetErr] = useState<string | null>(null);

  const del = async (g: Gift) => {
    try { await api(`/events/${e.id}/gifts/${g.id}`, { method: 'DELETE' }); plan.reload();
      toast('Removed', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/gifts`, { body: { kind: g.kind, name: g.name, qty: g.qty, cost: g.cost, from_name: g.from_name } }).then(plan.reload) });
    } catch (x) { handleError(x); }
  };
  const saveSettings = async (body: Record<string, unknown>) => {
    try { plan.setData(await api<Plan>(`/events/${e.id}/plan/settings`, { method: 'PATCH', body })); setBudgetErr(null); return true; }
    catch (x) { if (x instanceof ApiError && x.field('gift_budget')) setBudgetErr(x.field('gift_budget')!); else handleError(x); return false; }
  };

  return <Screen>
    <PlanShell plan={plan}>{p => {
      const cur = catalog?.currencies.find(c => c.code === p.settings.currency) ?? { code: 'INR', symbol: '₹', per_inr: 1, amazon: 'www.amazon.in' };
      const fmt = (n: number) => moneyIn(n, cur);
      const local = (inr: number) => Math.max(1, Math.round(inr * cur.per_inr));
      const b = p.settings.gift_budget;
      const all = (catalog?.gift_ideas ?? []).filter(g => g.for.includes(p.settings.audience) && fits(g, p.settings.type));
      const under = b ? all.filter(g => local(g.price) <= b) : all;
      // Always at least three: if few fit the budget, fill with the cheapest of the rest and say so.
      const ideas: (GiftIdea & { over?: boolean })[] = under.length >= 3 ? under : [...under, ...all.filter(g => !under.includes(g)).sort((x, y) => x.price - y.price).slice(0, 3 - under.length).map(g => ({ ...g, over: true }))];
      const owed = p.gifts.received.filter(g => !g.thanked).length;
      const qty = Math.max(10, e.guest_count ?? 0);
      const budgetText = budget ?? (b ? String(b) : '');
      async function addIdea(g: GiftIdea) {
        const cost = b ? Math.min(b, local(g.price)) : local(g.price);
        try { await api(`/events/${e.id}/gifts`, { body: { kind: 'return', name: g.name, qty, cost } }); plan.reload(); toast(g.name + ' added to return gifts', { type: 'success' }); } catch (x) { handleError(x); }
      }
      return <>
        <Card>
          <H3>💡 Return gift ideas</H3>
          <Small muted>For {catalog?.audiences.find(a => a.id === p.settings.audience)?.label.toLowerCase() ?? 'your guests'} at a {p.settings.type === 'other' ? 'party' : p.settings.type}. Set a budget per gift and we'll find ideas under it on Amazon.</Small>
          <Chips scroll>{(catalog?.currencies ?? []).map(c => <Chip key={c.code} label={c.code} selected={c.code === cur.code} onPress={() => saveSettings({ currency: c.code })} />)}</Chips>
          <Row>
            <Field value={budgetText} onChangeText={t => setBudget(t.replace(/\D/g, ''))} placeholder={'Budget per gift (' + cur.symbol.trim() + ')'} accessibilityLabel={'Budget per gift in ' + cur.code} keyboardType="number-pad" style={{ flex: 1 }} error={budgetErr}
              onSubmitEditing={async () => { if (await saveSettings({ gift_budget: budgetText ? parseInt(budgetText, 10) : null })) setBudget(null); }} />
            <Button small title={b && budget === null ? '✓ Saved' : 'Set budget'} onPress={async () => { if (await saveSettings({ gift_budget: budgetText ? parseInt(budgetText, 10) : null })) { setBudget(null); toast(budgetText ? 'Budget set: ' + fmt(parseInt(budgetText, 10)) + ' a gift' : 'Budget cleared'); } }} />
          </Row>
          {ideas.map(g => <View key={g.id} style={{ gap: 6, paddingVertical: 6 }}>
            <Row gap={10}>
              <Text style={{ fontSize: 28 }}>{g.emoji}</Text>
              <View style={{ flex: 1 }}><T style={{ fontWeight: '800' }}>{g.name}</T>
                <XS muted>About {fmt(local(g.price))} each{g.over ? ' · a little over your budget' : b ? ' · Amazon results under ' + fmt(b) : ''}</XS></View>
            </Row>
            <Row gap={8}>
              <Button small kind="secondary" title="🛒 Find on Amazon" onPress={() => openLink(amazonUrl(cur, g.q, b))} style={{ flex: 1.3 }} />
              <Button small kind="ghost" title="＋ Add to list" onPress={() => addIdea(g)} style={{ flex: 1 }} />
            </Row>
          </View>)}
          <XS muted>Prices are rough guides. Amazon shows what's in stock at your budget.</XS>
        </Card>

        <Card>
          <Between><H3>🎁 Return gifts</H3><Small muted>Total {fmt(p.gifts.budget)}</Small></Between>
          {p.gifts.returns.length ? p.gifts.returns.map(g => <Between key={g.id}>
            <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }}>{g.name}</T><XS muted>{g.qty} × {fmt(g.cost ?? 0)} = {fmt((g.qty ?? 0) * (g.cost ?? 0))}</XS></View>
            <IconButton label={'Remove ' + g.name} icon="✕" onPress={() => del(g)} />
          </Between>) : <Small muted>Nothing on the list yet. Add an idea above or type your own.</Small>}
          <Row><Field value={r.name} onChangeText={name => setR({ ...r, name })} placeholder="e.g. Scented candle" accessibilityLabel="Return gift" style={{ flex: 1 }} />
            <Field value={r.qty} onChangeText={qty2 => setR({ ...r, qty: qty2 })} placeholder="Qty" accessibilityLabel="Quantity" keyboardType="number-pad" style={{ width: 70 }} />
            <Field value={r.cost} onChangeText={cost => setR({ ...r, cost })} placeholder={cur.symbol.trim() + ' each'} accessibilityLabel={'Cost each in ' + cur.code} keyboardType="number-pad" style={{ width: 84 }} /></Row>
          {rErr ? <Small style={{ color: '#FF7A7A' }}>⚠️ Add a name, quantity and cost.</Small> : null}
          <Button small title="＋ Add return gift" onPress={async () => {
            const q = parseInt(r.qty, 10), cost = parseInt(r.cost, 10);
            if (!r.name.trim() || !(q > 0) || !(cost >= 0)) { setRErr(true); return; }
            setRErr(false);
            try { await api(`/events/${e.id}/gifts`, { body: { kind: 'return', name: r.name.trim(), qty: q, cost } }); setR({ ...r, name: '', cost: '' }); plan.reload(); toast('Return gift added', { type: 'success' }); } catch (x) { handleError(x); }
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

/* ======================= Decor ======================= */
type Picked = { kind: 'idea'; idea: DecorIdea } | { kind: 'photo'; photo: DecorPhoto };

export function DecorTab({ e, setEvent }: TabProps) {
  const plan = usePlan(e.id);
  const { catalog, toast, handleError, me } = useApp();
  const { width } = useFrame();
  const [open, setOpen] = useState<Picked | null>(null);
  const [uploading, setUploading] = useState(false);
  const shot = useRef<ViewRef>(null);
  const [sharing, setSharing] = useState(false);
  const themes = catalog?.themes ?? [];
  const cardW = Math.floor((width - 32 - 12) / 2);

  const setTheme = async (theme: string) => { try { setEvent(await api(`/events/${e.id}`, { method: 'PATCH', body: { theme } })); } catch (x) { handleError(x); } };
  const ideas = useMemo(() => (catalog?.decor ?? []).filter(d => e.theme && d.themes.includes(e.theme) && fits(d, e.type)), [catalog, e.theme, e.type]);

  async function addPhoto() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (r.canceled) return;
    const a = r.assets[0];
    if ((a.fileSize ?? 0) > 10e6) { toast('That picture is over 10 MB. Pick a smaller one.', { type: 'error' }); return; }
    setUploading(true);
    try {
      const { manipulateAsync, SaveFormat } = await import('expo-image-manipulator');
      const jpg = await manipulateAsync(a.uri, [{ resize: { width: 1600 } }], { compress: 0.88, format: SaveFormat.JPEG });
      const form = new FormData();
      await appendFile(form, 'file', jpg.uri, 'decor.jpg', 'image/jpeg');
      await upload(`/events/${e.id}/decor/photos`, form);
      plan.reload(); toast('Decor photo added', { type: 'success' });
    } catch (x) { if (x instanceof ApiError && x.field('file')) toast(x.field('file')!, { type: 'error' }); else handleError(x); }
    finally { setUploading(false); }
  }
  async function setFinal(final: { kind: 'idea'; id: string } | { kind: 'photo'; id: number } | null) {
    try {
      plan.setData(await api<Plan>(`/events/${e.id}/decor/final`, { method: 'PUT', body: final ?? { kind: null } }));
      toast(final ? 'Marked as your final decor. "Decor finalised" is ticked in To-dos.' : 'Final decor cleared', { type: 'success' });
    } catch (x) { handleError(x); }
  }
  async function share(p: Picked) {
    setSharing(true);
    const text = p.kind === 'idea' ? `Decor idea for ${e.name}: ${p.idea.title}. ${p.idea.text}` : `Decor reference for ${e.name}${p.photo.caption ? ': ' + p.photo.caption : ''}`;
    try {
      const how = p.kind === 'idea' ? await shareCardImage(shot.current, 'decor-' + p.idea.id, text) : await shareImageUrl(p.photo.url, 'decor-' + p.photo.id, text);
      toast(how === 'downloaded' ? 'Picture saved. Send it to your decorator.' : 'Shared', { type: 'success' });
    } catch (x) { if ((x as Error)?.name !== 'AbortError') toast('Couldn\'t share that picture. Try again.', { type: 'error' }); }
    finally { setSharing(false); }
  }
  async function removePhoto(ph: DecorPhoto) {
    try { await api(`/events/${e.id}/decor/photos/${ph.id}`, { method: 'DELETE' }); setOpen(null); plan.reload(); toast('Photo removed'); } catch (x) { handleError(x); }
  }
  async function toTodo(title: string) {
    try { await api(`/events/${e.id}/tasks`, { body: { title: 'Decor: ' + title, phase: 'before', assignee: me?.name.split(' ')[0], due_at: new Date(new Date(e.starts_at).getTime() - 864e5).toISOString() } }); toast('Added to your to-dos', { type: 'success' }); }
    catch (x) { handleError(x); }
  }

  if (!e.theme) return <Screen><Card tone="sun" style={{ alignItems: 'center' }}>
    <Text style={{ fontSize: 40 }}>🎨</Text><H3>Pick a theme to see decor ideas</H3><Small muted>We'll show setups and photo spots that match your {e.type === 'other' ? 'event' : e.type}.</Small>
    <Chips>{themes.map(t => <Chip key={t.id} label={t.emoji + ' ' + t.label} onPress={() => setTheme(t.id)} />)}</Chips>
  </Card></Screen>;

  return <Screen>
    <PlanShell plan={plan}>{p => {
      const fin = p.decor_final;
      const finIdea = fin?.kind === 'idea' ? catalog?.decor.find(d => d.id === fin.id) : undefined;
      const finPhoto = fin?.kind === 'photo' ? p.decor_photos.find(x => x.id === fin.id) : undefined;
      const isFinal = (pk: Picked) => !!fin && (pk.kind === 'idea' ? fin.kind === 'idea' && fin.id === pk.idea.id : fin.kind === 'photo' && fin.id === pk.photo.id);
      return <>
        {finIdea || finPhoto ? <Card tone="sun" onPress={() => setOpen(finIdea ? { kind: 'idea', idea: finIdea } : { kind: 'photo', photo: finPhoto! })} accessibilityLabel="Your final decor">
          <Row gap={12}>
            {finIdea ? <DecorArt scene={finIdea.scene} pal={finIdea.pal} width={84} radius={10} /> : <Image source={{ uri: finPhoto!.thumb }} style={{ width: 84, height: 56, borderRadius: 10 }} contentFit="cover" />}
            <View style={{ flex: 1 }}><XS muted>✅ Final decor</XS><T style={{ fontWeight: '800' }}>{finIdea?.title ?? finPhoto?.caption ?? 'Your photo'}</T></View>
          </Row>
        </Card> : null}
        <Chips scroll>{themes.map(t => <Chip key={t.id} label={t.emoji + ' ' + t.label} selected={e.theme === t.id} onPress={() => setTheme(t.id)} />)}</Chips>

        <Between><H3>📷 Your decor photos</H3><Button small kind="secondary" title={uploading ? 'Adding…' : '＋ Add photo'} loading={uploading} onPress={addPhoto} /></Between>
        {p.decor_photos.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {p.decor_photos.map(ph => <Pressable key={ph.id} accessibilityRole="button" accessibilityLabel={'Open decor photo' + (ph.caption ? ' ' + ph.caption : '')} onPress={() => setOpen({ kind: 'photo', photo: ph })}>
            <Image source={{ uri: ph.thumb }} style={{ width: cardW, height: Math.round(cardW * 2 / 3), borderRadius: 14 }} contentFit="cover" />
            {isFinal({ kind: 'photo', photo: ph }) ? <View style={{ position: 'absolute', top: 6, left: 6 }}><Sticker tone="mint" label="Final" /></View> : null}
          </Pressable>)}
        </View> : <Small muted>Saw something you love? Add screenshots or photos here to keep them with your event and send them to your decorator.</Small>}

        <H3 style={{ marginTop: 8 }}>✨ Ideas for your {themes.find(t => t.id === e.theme)?.label ?? ''} {e.type === 'other' ? 'event' : e.type}</H3>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {ideas.map(d => <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={'Open decor idea ' + d.title} onPress={() => setOpen({ kind: 'idea', idea: d })} style={{ width: cardW, gap: 6 }}>
            <DecorArt scene={d.scene} pal={d.pal} width={cardW} radius={14} />
            {isFinal({ kind: 'idea', idea: d }) ? <View style={{ position: 'absolute', top: 6, left: 6 }}><Sticker tone="mint" label="Final" /></View> : null}
            <Small style={{ fontWeight: '700' }} numberOfLines={2}>{d.title}</Small>
          </Pressable>)}
        </View>

        <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.kind === 'idea' ? open.idea.title : 'Your decor photo'}>
          {open ? <>
            {open.kind === 'idea' ? <>
              <View ref={shot} collapsable={false} style={{ gap: 8, padding: 10, borderRadius: 18, backgroundColor: open.idea.pal[0] }}>
                <DecorArt scene={open.idea.scene} pal={open.idea.pal} width={Math.min(width, 430) - 60} />
                <Text style={{ fontWeight: '800', fontSize: 16, color: luminanceDark(open.idea.pal[0]) ? '#fff' : '#1C1228' }}>{open.idea.title}</Text>
                <Text style={{ fontSize: 13, color: luminanceDark(open.idea.pal[0]) ? '#E9E2F5' : '#4F4162' }}>{open.idea.text}</Text>
                <Row gap={6}>{open.idea.pal.map(s => <View key={s} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: s, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' }} />)}</Row>
              </View>
            </> : <Image source={{ uri: open.photo.url }} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 16 }} contentFit="contain" />}
            <Button title="📤 Share with your decorator" loading={sharing} onPress={() => share(open)} />
            {isFinal(open) ? <Button kind="secondary" title="✓ This is your final decor · undo" onPress={() => setFinal(null)} />
              : <Button kind="secondary" title="⭐ Mark as final decor" onPress={() => setFinal(open.kind === 'idea' ? { kind: 'idea', id: open.idea.id } : { kind: 'photo', id: open.photo.id })} />}
            <XS muted center>Marking a final decor is optional. It ticks "Decor finalised" on your to-dos.</XS>
            {open.kind === 'idea' ? <Button kind="ghost" title="＋ Add to to-dos" onPress={() => toTodo(open.idea.title)} />
              : <Button kind="ghost" title="🗑️ Remove photo" onPress={() => removePhoto(open.photo)} />}
          </> : null}
        </Sheet>
      </>;
    }}</PlanShell>
  </Screen>;
}
function luminanceDark(hex: string) {
  const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.4;
}

/* ======================= To-dos ======================= */
export function PrepTab({ e }: TabProps) {
  const plan = usePlan(e.id);
  const { me, toast, handleError } = useApp();
  const [open, setOpen] = useState(false);
  const [t, setT] = useState({ title: '', phase: 'before' as Task['phase'], assignee: '', date: '', time: '18:00' });
  const [err, setErr] = useState<string | null>(null);

  const toggle = async (task: Task) => { try { await api(`/events/${e.id}/tasks/${task.id}`, { method: 'PATCH', body: { done: !task.done } }); plan.reload(); } catch (x) { handleError(x); } };
  const remove = async (task: Task) => {
    try {
      await api(`/events/${e.id}/tasks/${task.id}`, { method: 'DELETE' }); plan.reload();
      toast('Removed "' + task.title + '"', { actionLabel: 'Undo', onAction: () => api(`/events/${e.id}/tasks`, { body: { title: task.title, phase: task.phase, assignee: task.assignee, due_at: task.due_at, key: task.key ?? null } }).then(plan.reload) });
    } catch (x) { handleError(x); }
  };
  async function save() {
    if (!t.title.trim()) { setErr('Give the to-do a name.'); return; }
    const due = fromInputs(t.date, t.time);
    try { await api(`/events/${e.id}/tasks`, { body: { title: t.title.trim(), phase: t.phase, assignee: t.assignee.trim() || null, due_at: due?.toISOString() ?? null } }); setOpen(false); plan.reload(); toast('To-do added', { type: 'success' }); }
    catch (x) { handleError(x); }
  }
  const TaskRow = ({ task }: { task: Task }) => <Row style={{ alignItems: 'flex-start', opacity: task.done ? 0.6 : 1 }}>
    <Check on={task.done} label={(task.done ? 'Mark not done: ' : 'Mark done: ') + task.title} onPress={() => toggle(task)} />
    <View style={{ flex: 1, gap: 2, paddingTop: 10 }}>
      <T style={{ fontWeight: '700', textDecorationLine: task.done ? 'line-through' : 'none' }}>{task.title}</T>
      <Row gap={6}>{task.assignee ? <><Avatar name={task.assignee} size={18} /><XS muted>{task.assignee}</XS></> : null}
        <XS muted style={task.overdue ? { color: '#FF7A7A', fontWeight: '800' } : undefined}>{task.due_at ? (task.overdue ? 'Overdue · was due ' + fmtDate(task.due_at) : 'Due ' + fmtDate(task.due_at) + ', ' + fmtTime(task.due_at)) : 'No due date'}</XS></Row>
    </View>
    <IconButton label={'Remove ' + task.title} icon="✕" onPress={() => remove(task)} />
  </Row>;

  return <Screen footer={<Button kind="secondary" title="＋ Add a to-do" onPress={() => { setT({ title: '', phase: 'before', assignee: me?.name.split(' ')[0] ?? '', date: toDateInput(new Date(Date.now() + 2 * 864e5)), time: '18:00' }); setErr(null); setOpen(true); }} />}>
    <PlanShell plan={plan}>{p => {
      const done = p.tasks.filter(x => x.done).length; const overdue = p.tasks.filter(x => x.overdue).length;
      const basics = p.tasks.filter(x => x.key);
      return <>
        <Card><Between><T style={{ fontWeight: '700' }}>{done} of {p.tasks.length} done</T>{overdue ? <Sticker tone="hot" label={overdue + ' overdue'} /> : null}</Between><Progress value={done / Math.max(1, p.tasks.length)} />
          <XS muted>🔔 We'll remind you the morning before a to-do is due, and again 2 hours before.{Platform.OS === 'web' ? ' Without the phone app, reminders come by email.' : ''}</XS></Card>
        {basics.length ? <Card><H3>✅ The basics</H3>{basics.map(task => <TaskRow key={task.id} task={task} />)}</Card> : null}
        {PHASES.map(([k, l]) => {
          const items = p.tasks.filter(x => x.phase === k && !x.key);
          return <Card key={k}><H3>{l}</H3>{items.length ? items.map(task => <TaskRow key={task.id} task={task} />) : <Small muted>Nothing yet.</Small>}</Card>;
        })}
        {!p.tasks.length ? <Empty emoji="✅" title="No to-dos" /> : null}
      </>;
    }}</PlanShell>
    <Sheet visible={open} onClose={() => setOpen(false)} title="New to-do">
      <Field label="What needs doing?" value={t.title} onChangeText={title => { setT({ ...t, title }); setErr(null); }} placeholder="e.g. Pick up the cake" error={err} autoFocus />
      <Seg label="When" value={t.phase} onChange={phase => setT({ ...t, phase })} options={[['before', 'Before'], ['during', 'During'], ['after', 'After']]} />
      <Field label="Assignee" value={t.assignee} onChangeText={assignee => setT({ ...t, assignee })} />
      <Row><DateField label="Due date" value={t.date} onChange={date => setT({ ...t, date })} style={{ flex: 1.4 }} /><TimeField label="Time" value={t.time} onChange={time => setT({ ...t, time })} style={{ flex: 1 }} /></Row>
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
