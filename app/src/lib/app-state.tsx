import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { api, ApiError, onOfflineChange, setToken, setUnauthorizedHandler, tokenStore } from './api';
import { palettes, Palette } from './theme';
import type { Catalog, Me } from './types';

type Toast = { id: number; text: string; type?: 'info' | 'success' | 'error' | 'offline'; actionLabel?: string; onAction?: () => void; ms?: number };
type PaywallReq = { reason: string; eventId?: number; message?: string; onSuccess?: () => void };

interface AppCtx {
  ready: boolean;
  me: Me | null;
  setMe: (m: Me | null) => void;
  signIn: (token: string, me: Me) => Promise<void>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  c: Palette;
  dark: boolean;
  catalog: Catalog | null;
  offline: boolean;
  toast: (text: string, o?: Omit<Toast, 'id' | 'text'>) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  paywall: PaywallReq | null;
  openPaywall: (p: PaywallReq) => void;
  closePaywall: () => void;
  /** Show an ApiError nicely: paywall, offline toast, or message toast. */
  handleError: (e: unknown, ctx?: { eventId?: number; onSuccess?: () => void }) => void;
}

const Ctx = createContext<AppCtx>(null as any);
export const useApp = () => useContext(Ctx);
export const useColors = () => useContext(Ctx).c;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [offline, setOfflineState] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [paywall, setPaywall] = useState<PaywallReq | null>(null);
  const seq = useRef(1);

  const dismissToast = useCallback((id: number) => setToasts(t => t.filter(x => x.id !== id)), []);
  const toast = useCallback((text: string, o: Omit<Toast, 'id' | 'text'> = {}) => {
    const id = seq.current++;
    setToasts(t => [...t.slice(-2), { id, text, ...o }]);
    setTimeout(() => dismissToast(id), o.ms ?? (o.actionLabel ? 5000 : 2800));
  }, [dismissToast]);

  const signOut = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST', body: {} }); } catch {}
    setToken(null); await tokenStore.set(null); setMe(null);
  }, []);

  const signIn = useCallback(async (t: string, m: Me) => { setToken(t); await tokenStore.set(t); setMe(m); }, []);
  const refreshMe = useCallback(async () => { setMe(await api<Me>('/me')); }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => { setToken(null); tokenStore.set(null); setMe(null); });
    const off = onOfflineChange(setOfflineState);
    (async () => {
      const t = await tokenStore.get();
      if (t) {
        setToken(t);
        try { setMe(await api<Me>('/me')); } catch (e) { if (e instanceof ApiError && e.status === 401) await tokenStore.set(null); }
      }
      api<Catalog>('/catalog').then(setCatalog).catch(() => {});
      setReady(true);
    })();
    return off;
  }, []);

  useEffect(() => {
    if (!offline) return;
    const t = setInterval(() => { api('/health').catch(() => {}); }, 10000);
    return () => clearInterval(t);
  }, [offline]);
  // Catalog may fail on first launch offline; retry when we come back.
  useEffect(() => { if (!offline && !catalog && ready) api<Catalog>('/catalog').then(setCatalog).catch(() => {}); }, [offline, catalog, ready]);

  const pref = me?.theme ?? 'system';
  const dark = pref === 'system' ? scheme !== 'light' : pref === 'dark';
  const c = dark ? palettes.dark : palettes.light;

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.body.style.backgroundColor = c.bg;
  }, [c.bg]);

  const handleError = useCallback((e: unknown, ctx: { eventId?: number; onSuccess?: () => void } = {}) => {
    if (e instanceof ApiError) {
      if (e.paywall) { setPaywall({ reason: e.paywall, eventId: e.data?.event_id ?? ctx.eventId, message: e.message, onSuccess: ctx.onSuccess }); return; }
      toast(e.message, { type: e.offline ? 'offline' : 'error' });
      return;
    }
    if ((e as any)?.name === 'AbortError') return;
    toast('Something went wrong. Try again.', { type: 'error' });
  }, [toast]);

  const value = useMemo<AppCtx>(() => ({
    ready, me, setMe, signIn, signOut, refreshMe, c, dark, catalog, offline, toast, toasts, dismissToast,
    paywall, openPaywall: setPaywall, closePaywall: () => setPaywall(null), handleError,
  }), [ready, me, signIn, signOut, refreshMe, c, dark, catalog, offline, toast, toasts, dismissToast, paywall, handleError]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
