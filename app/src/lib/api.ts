import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Set EXPO_PUBLIC_API_URL in app/.env, e.g. https://api.yourdomain.in/api.
 * The browser build served from yourdomain.in finds api.yourdomain.in on its own, so one web build works on any domain.
 */
function webGuess(): string | null {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return null;
  const host = location.hostname.replace(/^www\./, '');
  if (host === 'localhost' || /^[\d.]+$/.test(host)) return null;
  return `${location.protocol}//api.${host}/api`;
}
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || webGuess() || (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl || 'http://localhost:8000/api').replace(/\/$/, '');

const TOKEN_KEY = 'afterparty.token';

export const tokenStore = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async set(v: string | null) {
    if (Platform.OS === 'web') { v ? localStorage.setItem(TOKEN_KEY, v) : localStorage.removeItem(TOKEN_KEY); return; }
    v ? await SecureStore.setItemAsync(TOKEN_KEY, v) : await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  paywall?: 'guests' | 'uploads' | 'originals' | 'planner' | string;
  data: any;
  offline: boolean;
  constructor(status: number, message: string, data: any = {}, offline = false) {
    super(message);
    this.status = status;
    this.errors = data?.errors ?? {};
    this.paywall = data?.paywall;
    this.data = data;
    this.offline = offline;
  }
  /** First error for a field, for inline messages. */
  field(name: string) { return this.errors[name]?.[0]; }
}

let token: string | null = null;
let onUnauthorized: () => void = () => {};
const offlineListeners = new Set<(offline: boolean) => void>();
export const setToken = (t: string | null) => { token = t; };
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };
export const onOfflineChange = (fn: (o: boolean) => void) => { offlineListeners.add(fn); return () => { offlineListeners.delete(fn); }; };
let offline = false;
function setOffline(v: boolean) { if (v !== offline) { offline = v; offlineListeners.forEach(f => f(v)); } }
export const isOffline = () => offline;

type Opts = { method?: string; body?: any; form?: FormData; query?: Record<string, string | number | undefined | null>; signal?: AbortSignal };

export async function api<T = any>(path: string, opts: Opts = {}): Promise<T> {
  const qs = opts.query ? '?' + Object.entries(opts.query).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&') : '';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(API_URL + path + (qs.length > 1 ? qs : ''), {
      method: opts.method ?? (opts.body !== undefined || opts.form ? 'POST' : 'GET'),
      headers, signal: opts.signal,
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch (e: any) {
    if (e?.name === 'AbortError') throw e;
    setOffline(true);
    throw new ApiError(0, 'You\'re offline. Check your connection and try again.', {}, true);
  }
  setOffline(false);
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { onUnauthorized(); }
  if (!res.ok && res.status !== 202) {
    const msg = data?.message && !/^(Server Error|Unauthenticated\.)$/.test(data.message) ? data.message
      : res.status === 401 ? 'Please log in again.' : res.status >= 500 ? 'Something went wrong on our side. Try again.' : 'That didn\'t work.';
    throw new ApiError(res.status, msg, data);
  }
  return data as T;
}

/** Multipart upload with progress (fetch has none), via XMLHttpRequest. */
export function upload<T = any>(path: string, form: FormData, onProgress?: (f: number) => void, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_URL + path);
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) xhr.setRequestHeader('Authorization', 'Bearer ' + token);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
    xhr.onload = () => {
      let data: any = {};
      try { data = JSON.parse(xhr.responseText); } catch {}
      setOffline(false);
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new ApiError(xhr.status, data?.message || 'Upload failed.', data));
    };
    xhr.onerror = () => { setOffline(true); reject(new ApiError(0, 'You\'re offline.', {}, true)); };
    xhr.onabort = () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
    signal?.addEventListener('abort', () => xhr.abort());
    xhr.send(form);
  });
}

/** Append a local file (native uri or web blob url) to a FormData. */
export async function appendFile(form: FormData, field: string, uri: string, name: string, type: string) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append(field, blob, name);
  } else {
    form.append(field, { uri, name, type } as any);
  }
}
