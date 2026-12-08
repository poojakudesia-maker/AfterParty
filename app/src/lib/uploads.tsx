import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { ApiError, appendFile, onOfflineChange, isOffline, upload } from './api';
import type { Photo } from './types';

export type UploadStatus = 'queued' | 'preparing' | 'uploading' | 'done' | 'failed' | 'waiting' | 'blocked';
export interface UploadItem {
  id: string; eventId: number; uri: string; kind: 'photo' | 'video'; fileName: string; mime: string; size?: number;
  duration?: number | null; privacy: 'everyone' | 'only_me'; status: UploadStatus; progress: number; error?: string; note?: string; photo?: Photo;
}
export interface PickedAsset { uri: string; type?: string | null; mimeType?: string | null; fileName?: string | null; fileSize?: number | null; width?: number; height?: number; duration?: number | null }

interface Ctx {
  items: UploadItem[];
  add: (eventId: number, assets: PickedAsset[], privacy: 'everyone' | 'only_me') => void;
  retry: (id?: string) => void;
  cancel: (id: string) => UploadItem | undefined;
  restore: (item: UploadItem) => void;
  clearDone: (eventId: number) => void;
  /** Called when a paywall blocks uploads; the screen opens it. */
  blockedReason: string | null;
  clearBlocked: () => void;
}
const C = createContext<Ctx>(null as any);
export const useUploads = () => useContext(C);

const CONCURRENCY = 3;
const MAX_PX = 2560;

/** Photos are shrunk to 2560px JPEG on the phone first: faster on mobile data and turns HEIC into JPEG. */
async function prepare(item: UploadItem): Promise<{ uri: string; name: string; type: string; note?: string }> {
  if (item.kind === 'video') return { uri: item.uri, name: item.fileName, type: item.mime };
  const heic = /heic|heif/i.test(item.mime) || /\.(heic|heif)$/i.test(item.fileName);
  const r = await manipulateAsync(item.uri, [{ resize: { width: MAX_PX } }], { compress: 0.85, format: SaveFormat.JPEG });
  return { uri: r.uri, name: item.fileName.replace(/\.\w+$/, '') + '.jpg', type: 'image/jpeg', note: heic ? 'Converted from HEIC' : item.size && item.size > 15e6 ? 'Compressed to fit' : undefined };
}

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [blockedReason, setBlocked] = useState<string | null>(null);
  const ref = useRef(items); ref.current = items;
  const aborts = useRef(new Map<string, AbortController>());
  const running = useRef(new Set<string>());

  const patch = useCallback((id: string, p: Partial<UploadItem>) => setItems(xs => xs.map(x => (x.id === id ? { ...x, ...p } : x))), []);

  const run = useCallback(async (item: UploadItem) => {
    running.current.add(item.id);
    const ac = new AbortController(); aborts.current.set(item.id, ac);
    try {
      patch(item.id, { status: 'preparing', progress: 0, error: undefined });
      const f = await prepare(item);
      if (f.note) patch(item.id, { note: f.note });
      const form = new FormData();
      await appendFile(form, 'file', f.uri, f.name, f.type);
      form.append('privacy', item.privacy);
      patch(item.id, { status: 'uploading' });
      const photo = await upload<Photo>(`/events/${item.eventId}/photos`, form, p => patch(item.id, { progress: p }), ac.signal);
      patch(item.id, { status: 'done', progress: 1, photo });
    } catch (e: any) {
      if (e?.name === 'AbortError') return;
      if (e instanceof ApiError && e.offline) patch(item.id, { status: 'waiting', error: 'Will upload when you\'re back online' });
      else if (e instanceof ApiError && e.paywall) { patch(item.id, { status: 'blocked', error: e.message }); setBlocked(e.paywall); }
      else patch(item.id, { status: 'failed', error: e?.message || 'Upload failed' });
    } finally {
      running.current.delete(item.id); aborts.current.delete(item.id);
    }
  }, [patch]);

  // Pump: keep up to CONCURRENCY uploads going.
  useEffect(() => {
    if (isOffline()) return;
    const free = CONCURRENCY - running.current.size;
    if (free <= 0) return;
    items.filter(x => x.status === 'queued' && !running.current.has(x.id)).slice(0, free).forEach(run);
  }, [items, run]);

  // Back online: waiting items go back in the queue.
  useEffect(() => onOfflineChange(off => {
    if (!off) setItems(xs => xs.map(x => (x.status === 'waiting' ? { ...x, status: 'queued', error: undefined } : x)));
  }), []);

  const add = useCallback((eventId: number, assets: PickedAsset[], privacy: 'everyone' | 'only_me') => {
    const now = Date.now();
    setItems(xs => [...xs, ...assets.map((a, i): UploadItem => {
      const kind = a.type === 'video' || a.mimeType?.startsWith('video/') ? 'video' : 'photo';
      const name = a.fileName || `${kind}-${now}-${i}.${kind === 'video' ? 'mp4' : 'jpg'}`;
      const tooBigVideo = kind === 'video' && (a.fileSize ?? 0) > 60e6;
      return {
        id: `${now}-${i}-${Math.random().toString(36).slice(2, 6)}`, eventId, uri: a.uri, kind, fileName: name,
        mime: a.mimeType || (kind === 'video' ? 'video/mp4' : 'image/jpeg'), size: a.fileSize ?? undefined, duration: a.duration,
        privacy, progress: 0,
        status: tooBigVideo ? 'failed' : isOffline() ? 'waiting' : 'queued',
        error: tooBigVideo ? 'Videos can be up to 60 MB. Trim it and try again.' : isOffline() ? 'Will upload when you\'re back online' : undefined,
      };
    })]);
  }, []);

  const retry = useCallback((id?: string) => setItems(xs => xs.map(x => ((id ? x.id === id : x.status === 'failed') && (x.status === 'failed' || x.status === 'blocked') ? { ...x, status: 'queued', error: undefined, progress: 0 } : x))), []);

  const cancel = useCallback((id: string) => {
    aborts.current.get(id)?.abort();
    const it = ref.current.find(x => x.id === id);
    setItems(xs => xs.filter(x => x.id !== id));
    return it;
  }, []);
  const restore = useCallback((item: UploadItem) => setItems(xs => [...xs, { ...item, status: 'queued', progress: 0, error: undefined }]), []);
  const clearDone = useCallback((eventId: number) => setItems(xs => xs.filter(x => !(x.eventId === eventId && x.status === 'done'))), []);

  return <C.Provider value={{ items, add, retry, cancel, restore, clearDone, blockedReason, clearBlocked: () => setBlocked(null) }}>{children}</C.Provider>;
}

export const isWeb = Platform.OS === 'web';
