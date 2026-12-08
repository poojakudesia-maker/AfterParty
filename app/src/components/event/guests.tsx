import { useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import * as Contacts from 'expo-contacts/legacy';
import { api, ApiError } from '@/lib/api';
import { useApp } from '@/lib/app-state';
import { useLoad } from '@/lib/use-load';
import type { Guest } from '@/lib/types';
import { Avatar, Banner, Between, Button, Chip, Chips, Empty, Field, Loading, Row, Screen, Sheet, Small, Sticker, T } from '../ui';
import type { TabProps } from './types';

type GuestList = { data: Guest[]; limit: number | null; total: number };
const FILTERS = [['', 'All'], ['going', 'Going'], ['maybe', 'Maybe'], ['no', 'No'], ['none', 'Waiting']] as const;

export function Guests({ e, reload: reloadEvent }: TabProps) {
  const { c, toast, handleError, openPaywall } = useApp();
  const [q, setQ] = useState(''); const [rsvp, setRsvp] = useState('');
  const list = useLoad(() => api<GuestList>(`/events/${e.id}/guests`, { query: { q, rsvp } }), [q, rsvp]);
  const [sheet, setSheet] = useState<null | 'add' | 'contacts'>(null);
  const [name, setName] = useState(''); const [contact, setContact] = useState('');
  const [err, setErr] = useState<string | null>(null); const [warnNoName, setWarnNoName] = useState(false); const [busy, setBusy] = useState(false);
  const [contacts, setContacts] = useState<{ id: string; name: string; phone: string }[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [denied, setDenied] = useState(false);

  const onList = useMemo(() => new Set((list.data?.data ?? []).map(g => (g.contact ?? '').replace(/\D/g, '').slice(-10))), [list.data]);

  async function add(guests: { name: string | null; contact: string }[], addFirstN = false) {
    setBusy(true);
    try {
      const r = await api<{ added: Guest[]; duplicates: string[]; skipped_over_limit: number }>(`/events/${e.id}/guests`, { body: { guests, add_first_n: addFirstN } });
      setSheet(null); setName(''); setContact(''); setPicked(new Set()); setWarnNoName(false);
      toast(`${r.added.length} added` + (r.duplicates.length ? ` · ${r.duplicates.length} already on the list` : '') + (r.skipped_over_limit ? ` · ${r.skipped_over_limit} over the limit` : ''), { type: 'success' });
      list.reload(); reloadEvent();
    } catch (x) {
      if (x instanceof ApiError && x.paywall === 'guests') {
        const room = x.data.room as number;
        setSheet(null);
        openPaywall({ reason: 'guests', eventId: e.id, message: `${x.message} You have room for ${room} more.`, onSuccess: () => add(guests) });
        if (room > 0) toast(`Or add the first ${room} only`, { actionLabel: `Add ${room}`, onAction: () => add(guests, true), ms: 8000 });
      } else if (x instanceof ApiError && Object.keys(x.errors).length) setErr(Object.values(x.errors)[0][0]);
      else handleError(x);
    } finally { setBusy(false); }
  }

  function submitManual() {
    setErr(null);
    const digits = contact.replace(/\D/g, '');
    const isEmail = /^\S+@\S+\.\S+$/.test(contact.trim());
    if (!isEmail && !/^(91)?[6-9]\d{9}$/.test(digits)) { setErr('Enter a 10-digit mobile number or an email.'); return; }
    if (onList.has(digits.slice(-10)) && !isEmail) { setErr('This number is already on your guest list.'); return; }
    if (!name.trim() && !warnNoName) { setWarnNoName(true); return; }
    add([{ name: name.trim() || null, contact: contact.trim() }]);
  }

  async function openContacts() {
    setSheet('contacts');
    if (Platform.OS === 'web') { setContacts([]); return; }
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== 'granted') { setDenied(true); return; }
    setDenied(false);
    const r = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name], sort: Contacts.SortTypes.FirstName });
    setContacts(r.data.filter(x => x.phoneNumbers?.length).map(x => ({ id: x.id ?? x.name, name: x.name, phone: x.phoneNumbers![0].number ?? '' })));
  }

  const counts = e.rsvp_counts;
  return (
    <Screen footer={<Row><Button title="＋ Add guest" kind="secondary" onPress={() => { setSheet('add'); setErr(null); }} style={{ flex: 1 }} /><Button title="📇 From contacts" onPress={openContacts} style={{ flex: 1 }} /></Row>}>
      <Field placeholder="Search guests" value={q} onChangeText={setQ} accessibilityLabel="Search guests" />
      <Chips scroll>{FILTERS.map(([k, l]) => <Chip key={k} label={l + (counts ? ' ' + (k === '' ? (e.guest_count ?? 0) : counts[k as keyof typeof counts]) : '')} selected={rsvp === k} onPress={() => setRsvp(k)} />)}</Chips>
      {list.data?.limit ? <Small faint>{list.data.total} of {list.data.limit} guests on Free</Small> : null}
      {!list.data ? <Loading /> : !list.data.data.length ? <Empty emoji="🫶" title={q || rsvp ? 'No one matches' : 'No guests yet'} text={q || rsvp ? 'Try another search or filter.' : 'Add people by hand or pick them from your contacts.'} /> :
        list.data.data.map(g => <Between key={g.id} style={{ paddingVertical: 8 }}>
          <Row style={{ flex: 1 }}>
            <Avatar name={g.name ?? g.contact} url={g.avatar_url} size={40} />
            <View style={{ flex: 1 }}><T numberOfLines={1} style={{ fontWeight: '700' }}>{g.name ?? 'No name'}</T><Small muted numberOfLines={1}>{g.contact}{g.on_app ? ' · on AfterParty' : ''}</Small></View>
          </Row>
          {g.rsvp ? <Sticker tone={g.rsvp === 'going' ? 'mint' : g.rsvp === 'maybe' ? 'sun' : 'line'} label={{ going: 'Going', maybe: 'Maybe', no: 'No' }[g.rsvp]} /> : <Small faint>Waiting</Small>}
          <Button small kind="ghost" title="✕" accessibilityLabel={'Remove ' + (g.name ?? g.contact)} onPress={async () => {
            try { await api(`/events/${e.id}/guests/${g.id}`, { method: 'DELETE' }); list.reload(); reloadEvent();
              toast((g.name ?? 'Guest') + ' removed', { actionLabel: 'Undo', onAction: () => add([{ name: g.name, contact: g.contact ?? '' }]) });
            } catch (x) { handleError(x); }
          }} />
        </Between>)}

      <Sheet visible={sheet === 'add'} onClose={() => setSheet(null)} title="Add a guest">
        <Field label="Name" value={name} onChangeText={v => { setName(v); setWarnNoName(false); }} placeholder="Ishita Rao" />
        <Field label="Mobile or email" value={contact} onChangeText={setContact} placeholder="98765 43210" keyboardType="email-address" autoCapitalize="none" error={err} />
        {warnNoName ? <Banner tone="warn" action={<Button small title="Add without a name" onPress={() => add([{ name: null, contact: contact.trim() }])} />}>No name? You'll only see their number in the list.</Banner> : null}
        <Button title="Add guest" loading={busy} onPress={submitManual} />
      </Sheet>

      <Sheet visible={sheet === 'contacts'} onClose={() => setSheet(null)} title="Pick from contacts">
        {Platform.OS === 'web' ? <Banner>Contacts work in the phone app. Add guests by hand here.</Banner> : denied ? <>
          <Banner tone="warn">AfterParty can't see your contacts. You can allow it in Settings, or add guests by hand.</Banner>
          <Button kind="secondary" title="Try again" onPress={openContacts} />
        </> : !contacts ? <Loading /> : <>
          {contacts.map(ct => {
            const already = onList.has(ct.phone.replace(/\D/g, '').slice(-10));
            const on = picked.has(ct.id);
            return <Pressable key={ct.id} disabled={already} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: already }}
              onPress={() => setPicked(s => { const n = new Set(s); on ? n.delete(ct.id) : n.add(ct.id); return n; })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, opacity: already ? 0.5 : 1 }}>
              <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : 'transparent' }} />
              <Avatar name={ct.name} size={36} />
              <View style={{ flex: 1 }}><T numberOfLines={1}>{ct.name}</T><Small muted>{already ? 'Already invited' : ct.phone}</Small></View>
            </Pressable>;
          })}
          <Button title={`Add ${picked.size || ''} guest${picked.size === 1 ? '' : 's'}`} disabled={!picked.size} loading={busy}
            onPress={() => add(contacts.filter(ct => picked.has(ct.id)).map(ct => ({ name: ct.name, contact: ct.phone })))} />
        </>}
      </Sheet>
    </Screen>
  );
}
