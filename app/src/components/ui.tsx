import { PHONE_WIDTH } from '@/lib/frame';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet,
  Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useApp, useColors } from '@/lib/app-state';
import { initials } from '@/lib/format';
import { radius, TAP } from '@/lib/theme';
import type { Cover } from '@/lib/types';

/* ---------- Text ---------- */
type TP = { children?: React.ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; faint?: boolean; numberOfLines?: number; center?: boolean; accessibilityRole?: any };
export function T({ children, style, muted, faint, numberOfLines, center, accessibilityRole }: TP) {
  const c = useColors();
  return <Text accessibilityRole={accessibilityRole} numberOfLines={numberOfLines} style={[{ color: faint ? c.text3 : muted ? c.text2 : c.text, fontSize: 15, lineHeight: 21 }, center && { textAlign: 'center' }, style]}>{children}</Text>;
}
export const H1 = (p: TP) => <T accessibilityRole="header" {...p} style={[{ fontSize: 26, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5 }, p.style]} />;
export const H2 = (p: TP) => <T accessibilityRole="header" {...p} style={[{ fontSize: 20, lineHeight: 25, fontWeight: '800', letterSpacing: -0.3 }, p.style]} />;
export const H3 = (p: TP) => <T accessibilityRole="header" {...p} style={[{ fontSize: 17, lineHeight: 22, fontWeight: '700' }, p.style]} />;
export const Small = (p: TP) => <T {...p} style={[{ fontSize: 13, lineHeight: 18 }, p.style]} />;
export const XS = (p: TP) => <T {...p} style={[{ fontSize: 11, lineHeight: 15 }, p.style]} />;

/* ---------- Layout ---------- */
export function Screen({ children, scroll = true, pad = true, style, footer, refreshing, onRefresh }: {
  children: React.ReactNode; scroll?: boolean; pad?: boolean; style?: StyleProp<ViewStyle>; footer?: React.ReactNode; refreshing?: boolean; onRefresh?: () => void;
}) {
  const c = useColors();
  const inner = <View style={[pad && { padding: 16, gap: 14 }, style]}>{children}</View>;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? <ScrollView contentContainerStyle={{ paddingBottom: footer ? 110 : 40 }} keyboardShouldPersistTaps="handled">{inner}</ScrollView> : <View style={{ flex: 1 }}>{inner}</View>}
      {footer ? <Dock>{footer}</Dock> : null}
    </KeyboardAvoidingView>
  );
}

/** One primary action, docked in the bottom third. */
export function Dock({ children }: { children: React.ReactNode }) {
  const c = useColors(); const ins = useSafeAreaInsets();
  return <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 16 + ins.bottom, backgroundColor: c.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line, gap: 8 }}>{children}</View>;
}

export const Row = ({ children, style, gap = 8 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) =>
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
export const Between = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) =>
  <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, style]}>{children}</View>;

export function Card({ children, style, onPress, accessibilityLabel, tone }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string; tone?: 'sun' | 'brand' }) {
  const c = useColors();
  const base: ViewStyle = { backgroundColor: tone === 'sun' ? c.surface2 : c.surface, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: tone === 'brand' ? c.brand : c.line, gap: 8 };
  if (onPress) return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [base, pressed && { transform: [{ scale: 0.98 }] }, style]}>{children}</Pressable>;
  return <View style={[base, style]}>{children}</View>;
}

/* ---------- Buttons ---------- */
type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({ title, onPress, kind = 'primary', loading, disabled, icon, small, style, accessibilityLabel }: {
  title: string; onPress?: () => void; kind?: BtnKind; loading?: boolean; disabled?: boolean; icon?: string; small?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const c = useColors();
  const bg = { primary: c.brand, secondary: c.surface2, ghost: 'transparent', danger: c.danger }[kind];
  const fg = { primary: c.brandInk, secondary: c.text, ghost: c.brand, danger: '#1A0505' }[kind];
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [{ minHeight: small ? 40 : 50, paddingHorizontal: small ? 14 : 20, borderRadius: radius.pill, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: disabled ? 0.45 : 1, borderWidth: kind === 'secondary' ? 1 : 0, borderColor: c.line }, pressed && { transform: [{ scale: 0.97 }] }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>
        {icon ? <Text style={{ fontSize: small ? 14 : 16 }}>{icon}</Text> : null}
        <Text numberOfLines={1} style={{ color: fg, fontWeight: '700', fontSize: small ? 14 : 16 }}>{title}</Text>
      </>}
    </Pressable>
  );
}

export function IconButton({ label, icon, onPress, style }: { label: string; icon: string; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [{ width: TAP, height: TAP, borderRadius: TAP / 2, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: c.surface2 }, style]}>
    <Text style={{ fontSize: 20, color: c.text }}>{icon}</Text>
  </Pressable>;
}

export function Chip({ label, selected, onPress, style }: { label: string; selected?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress}
    style={[{ minHeight: 38, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: selected ? c.sun : c.line, backgroundColor: selected ? c.sun : 'transparent', alignItems: 'center', justifyContent: 'center' }, selected && { transform: [{ rotate: '-1.5deg' }] }, style]}>
    <Text style={{ color: selected ? c.sunInk : c.text, fontWeight: '600', fontSize: 14 }}>{label}</Text>
  </Pressable>;
}

export function Chips({ children, scroll }: { children: React.ReactNode; scroll?: boolean }) {
  if (scroll) return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>{children}</ScrollView>;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Sticker({ label, tone = 'sun', tilt }: { label: string; tone?: 'sun' | 'hot' | 'ghost' | 'line' | 'mint'; tilt?: boolean }) {
  const c = useColors();
  const s = { sun: [c.sun, c.sunInk], hot: [c.hot, '#1A0510'], ghost: ['rgba(0,0,0,0.55)', '#FFF'], line: [c.surface, c.text], mint: [c.mint, '#04140C'] }[tone];
  return <View style={{ alignSelf: 'flex-start', backgroundColor: s[0], borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, transform: tilt ? [{ rotate: '-3deg' }] : [], borderWidth: tone === 'line' ? 1 : 0, borderColor: c.line }}>
    <Text style={{ color: s[1], fontWeight: '800', fontSize: 12 }}>{label}</Text>
  </View>;
}

/** Segmented control (two to four options). */
export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  const c = useColors();
  return <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: radius.pill, padding: 4, gap: 4 }}>
    {options.map(([v, l]) => <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
      style={{ flex: 1, minHeight: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: v === value ? c.surface : 'transparent', paddingHorizontal: 6 }}>
      <Text numberOfLines={1} style={{ color: v === value ? c.text : c.text2, fontWeight: '700', fontSize: 14 }}>{l}</Text>
    </Pressable>)}
  </View>;
}

/* ---------- Inputs ---------- */
export function Field({ label, error, hint, style, ...rest }: TextInputProps & { label?: string; error?: string | null; hint?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[{ gap: 6 }, style]}>
    {label ? <Text style={{ color: c.text2, fontWeight: '600', fontSize: 13 }}>{label}</Text> : null}
    <TextInput placeholderTextColor={c.text3} accessibilityLabel={label ?? rest.placeholder} {...rest}
      style={{ minHeight: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: error ? c.danger : c.line, backgroundColor: c.surface, color: c.text, paddingHorizontal: 14, fontSize: 16, ...(rest.multiline ? { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' } : {}) }} />
    {error ? <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 13 }}>⚠️ {error}</Text> : hint ? <Text style={{ color: c.text3, fontSize: 12 }}>{hint}</Text> : null}
  </View>;
}

/* ---------- Media ---------- */
export function Avatar({ name, url, size = 32, ring }: { name?: string | null; url?: string | null; size?: number; ring?: boolean }) {
  const c = useColors();
  const hue = ((name || '?').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) * 37) % 360;
  return <View accessibilityLabel={name ?? undefined} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: `hsl(${hue},70%,62%)`, alignItems: 'center', justifyContent: 'center', borderWidth: ring ? 2 : 0, borderColor: c.bg }}>
    {url ? <Image source={{ uri: url }} style={{ width: size, height: size }} /> : <Text style={{ color: '#14061F', fontWeight: '800', fontSize: size * 0.38 }}>{initials(name)}</Text>}
  </View>;
}

export function AvatarStack({ names }: { names: string[] }) {
  return <View style={{ flexDirection: 'row' }}>{names.slice(0, 4).map((n, i) => <View key={i} style={{ marginLeft: i ? -10 : 0 }}><Avatar name={n} size={30} ring /></View>)}</View>;
}

/** Event cover: uploaded image, or the gradient + emoji the prototype uses. */
export function CoverArt({ cover, height = 128, children, radiusTop = true }: { cover: Cover; height?: number; children?: React.ReactNode; radiusTop?: boolean }) {
  return <View style={{ height, overflow: 'hidden', borderTopLeftRadius: radiusTop ? radius.lg : 0, borderTopRightRadius: radiusTop ? radius.lg : 0, backgroundColor: `hsl(${cover.h1 ?? 18},80%,55%)`, alignItems: 'center', justifyContent: 'center' }}>
    {cover.image_url ? <Image source={{ uri: cover.image_url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: `hsl(${cover.h2 ?? 330},75%,38%)`, opacity: 0.55, transform: [{ skewY: '-12deg' }, { translateY: height * 0.45 }] }]} />
      <Text style={{ fontSize: Math.round(height * 0.4) }}>{cover.emoji ?? '🎉'}</Text>
    </>}
    {children}
  </View>;
}

/* ---------- Feedback ---------- */
export function Empty({ emoji = '✨', title, text, action }: { emoji?: string; title: string; text?: string; action?: React.ReactNode }) {
  return <View style={{ alignItems: 'center', padding: 28, gap: 10 }}>
    <Text style={{ fontSize: 52 }}>{emoji}</Text>
    <H2 center>{title}</H2>
    {text ? <T muted center>{text}</T> : null}
    {action}
  </View>;
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  const c = useColors();
  const o = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.timing(o, { toValue: 1, duration: 650, useNativeDriver: true }), Animated.timing(o, { toValue: 0.4, duration: 650, useNativeDriver: true })]));
    a.start(); return () => a.stop();
  }, [o]);
  return <View accessibilityLabel={label} accessibilityRole="progressbar" style={{ padding: 16, gap: 12 }}>
    {[0, 1, 2].map(i => <Animated.View key={i} style={{ opacity: o, height: i ? 84 : 150, borderRadius: radius.lg, backgroundColor: c.surface2 }} />)}
  </View>;
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const msg = (error as any)?.message ?? 'Something went wrong.';
  const offline = (error as any)?.offline;
  return <Empty emoji={offline ? '📡' : '😵‍💫'} title={offline ? 'You\'re offline' : 'That didn\'t load'} text={msg} action={<Button title="Try again" onPress={onRetry} />} />;
}

export function Banner({ children, tone = 'info', action }: { children: React.ReactNode; tone?: 'info' | 'warn' | 'error' | 'success'; action?: React.ReactNode }) {
  const c = useColors();
  const bg = { info: c.surface2, warn: c.sun, error: c.danger, success: c.mint }[tone];
  const fg = { info: c.text, warn: c.sunInk, error: '#1A0505', success: '#04140C' }[tone];
  return <View accessibilityRole="alert" style={{ backgroundColor: bg, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <Text style={{ color: fg, flex: 1, fontSize: 14, lineHeight: 19 }}>{children}</Text>{action}
  </View>;
}

export function Progress({ value }: { value: number }) {
  const c = useColors();
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={{ height: 8, borderRadius: 4, backgroundColor: c.surface2, overflow: 'hidden' }}>
    <View style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, height: 8, backgroundColor: c.brand, borderRadius: 4 }} />
  </View>;
}

/* ---------- Sheet ---------- */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const c = useColors(); const ins = useSafeAreaInsets();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable accessibilityLabel="Close" style={{ flex: 1, backgroundColor: c.overlay }} onPress={onClose} />
    {/* The height cap sits on this wrapper (a % of the screen). On the sheet itself it was a % of its own content, which cut off the bottom. */}
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', maxWidth: Platform.OS === 'web' ? PHONE_WIDTH : undefined, alignSelf: 'center', maxHeight: '88%' }}>
      <View accessibilityViewIsModal style={{ backgroundColor: c.bg, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: 16, paddingBottom: 16 + ins.bottom, flexShrink: 1, gap: 12 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        <Between><H2 style={{ flex: 1 }}>{title}</H2><IconButton label="Close" icon="✕" onPress={onClose} /></Between>
        <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>{children}</ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

/* ---------- Header ---------- */
export function Header({ title, sub, back = true, right, onBack }: { title: React.ReactNode; sub?: string; back?: boolean; right?: React.ReactNode; onBack?: () => void }) {
  const c = useColors(); const ins = useSafeAreaInsets(); const router = useRouter();
  return <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 8, paddingBottom: 8, backgroundColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    {back ? <IconButton label="Back" icon="‹" onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))} /> : <View style={{ width: 8 }} />}
    <View style={{ flex: 1, minWidth: 0 }}>
      {typeof title === 'string' ? <H3 numberOfLines={1}>{title}</H3> : title}
      {sub ? <XS muted numberOfLines={1}>{sub}</XS> : null}
    </View>
    {right}
  </View>;
}

/* ---------- Toasts (rendered once at the root) ---------- */
export function Toasts() {
  const { toasts, dismissToast, c } = useApp(); const ins = useSafeAreaInsets();
  if (!toasts.length) return null;
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: ins.bottom + 84, gap: 8 }}>
    {toasts.map(t => <View key={t.id} accessibilityLiveRegion="polite" accessibilityRole="alert"
      style={{ backgroundColor: t.type === 'error' ? c.danger : t.type === 'success' ? c.mint : c.text, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text style={{ flex: 1, color: t.type === 'error' ? '#1A0505' : t.type === 'success' ? '#04140C' : c.bg, fontWeight: '600' }}>{t.type === 'offline' ? '📡 ' : t.type === 'success' ? '✓ ' : ''}{t.text}</Text>
      {t.actionLabel ? <Pressable accessibilityRole="button" onPress={() => { t.onAction?.(); dismissToast(t.id); }} hitSlop={10} style={{ minHeight: TAP, justifyContent: 'center' }}>
        <Text style={{ color: t.type ? '#1A0505' : c.sun, fontWeight: '800' }}>{t.actionLabel}</Text></Pressable> : null}
    </View>)}
  </View>;
}

export function OfflineBar() {
  const { offline, c } = useApp(); const ins = useSafeAreaInsets();
  if (!offline) return null;
  // A browser that says it's online but can't reach us means the server is the problem, not the user's connection.
  const serverDown = Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine;
  return <View accessibilityRole="alert" style={{ paddingTop: ins.top + 6, paddingBottom: 6, paddingHorizontal: 12, backgroundColor: c.sun, alignItems: 'center' }}>
    <Text style={{ color: c.sunInk, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>{serverDown ? '⚠️ Can\'t reach AfterParty right now. Retrying…' : '📡 You\'re offline. Uploads will wait for you.'}</Text>
  </View>;
}
