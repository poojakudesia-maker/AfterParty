import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useApp } from '@/lib/app-state';
import { fromInputs, toDateInput, toTimeInput } from '@/lib/format';
import { radius } from '@/lib/theme';
import { Button, Sheet } from './ui';

type Props = { label?: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: string; style?: object; min?: string };

/** Pick a date (value 'YYYY-MM-DD') from a calendar. Browser: the browser's own calendar. Phones: the system picker. */
export function DateField(p: Props) { return <PickerField {...p} mode="date" />; }
/** Pick a time (value 'HH:MM'). */
export function TimeField(p: Props) { return <PickerField {...p} mode="time" />; }

function PickerField({ label, value, onChange, error, hint, style, min, mode }: Props & { mode: 'date' | 'time' }) {
  const { c, dark } = useApp();
  const [open, setOpen] = useState(false);
  const asDate = () => (mode === 'date' ? fromInputs(value, '12:00') : fromInputs('2000-01-01', value)) ?? new Date();
  const fromDate = (d: Date) => (mode === 'date' ? toDateInput(d) : toTimeInput(d));
  const shown = !value ? (mode === 'date' ? 'Pick a date' : 'Pick a time')
    : mode === 'date' ? asDate().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : asDate().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const box = { minHeight: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: error ? c.danger : c.line, backgroundColor: c.surface };

  let control: React.ReactNode;
  if (Platform.OS === 'web') {
    // A real <input type="date|time">: clicking anywhere on it opens the browser's calendar or clock.
    control = React.createElement('input', {
      type: mode, value, min, 'aria-label': label, 'aria-invalid': !!error,
      onChange: (e: any) => onChange(e.target.value),
      onClick: (e: any) => { try { e.currentTarget.showPicker?.(); } catch { /* older browsers open it themselves */ } },
      style: { ...box, borderStyle: 'solid', color: c.text, fontSize: 16, padding: '0 14px', width: '100%', boxSizing: 'border-box', fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', colorScheme: dark ? 'dark' : 'light', cursor: 'pointer', outline: 'none' },
    });
  } else {
    const press = () => {
      if (Platform.OS === 'android') {
        DateTimePickerAndroid.open({ mode, value: asDate(), is24Hour: false, minimumDate: min ? fromInputs(min, '00:00') ?? undefined : undefined, onValueChange: (_e, d) => d && onChange(fromDate(d)) });
      } else setOpen(true);
    };
    control = <Pressable accessibilityRole="button" accessibilityLabel={`${label ?? (mode === 'date' ? 'Date' : 'Time')}: ${shown}. Change`} onPress={press}
      style={{ ...box, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ color: value ? c.text : c.text3, fontSize: 16 }}>{shown}</Text>
      <Text style={{ fontSize: 16 }}>{mode === 'date' ? '📅' : '🕖'}</Text>
    </Pressable>;
  }

  return <View style={[{ gap: 6 }, style]}>
    {label ? <Text style={{ color: c.text2, fontWeight: '600', fontSize: 13 }}>{label}</Text> : null}
    {control}
    {error ? <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 13 }}>⚠️ {error}</Text> : hint ? <Text style={{ color: c.text3, fontSize: 12 }}>{hint}</Text> : null}
    {Platform.OS === 'ios' ? <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? (mode === 'date' ? 'Pick a date' : 'Pick a time')}>
      <DateTimePicker mode={mode} value={asDate()} display={mode === 'date' ? 'inline' : 'spinner'} themeVariant={dark ? 'dark' : 'light'} accentColor={c.brand}
        minimumDate={min ? fromInputs(min, '00:00') ?? undefined : undefined} onValueChange={(_e, d) => d && onChange(fromDate(d))} />
      <Button title="Done" onPress={() => setOpen(false)} />
    </Sheet> : null}
  </View>;
}
