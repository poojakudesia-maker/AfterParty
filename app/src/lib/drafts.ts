import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';

/** Small JSON drafts kept on this device (browser storage on web, a file on phones). */
const file = (key: string) => new File(Paths.document, `draft-${key}.json`);

export const drafts = {
  async get<T>(key: string): Promise<T | null> {
    try {
      if (Platform.OS === 'web') { const s = globalThis.localStorage?.getItem('afterparty.draft.' + key); return s ? JSON.parse(s) : null; }
      const f = file(key); return f.exists ? JSON.parse(await f.text()) : null;
    } catch { return null; }
  },
  async set(key: string, value: unknown) {
    try {
      if (Platform.OS === 'web') { globalThis.localStorage?.setItem('afterparty.draft.' + key, JSON.stringify(value)); return; }
      const f = file(key); if (!f.exists) f.create(); f.write(JSON.stringify(value));
    } catch { /* a lost draft is not worth an error */ }
  },
  async remove(key: string) {
    try {
      if (Platform.OS === 'web') { globalThis.localStorage?.removeItem('afterparty.draft.' + key); return; }
      const f = file(key); if (f.exists) f.delete();
    } catch { /* ignore */ }
  },
};

/** The create-event draft. Holds the wizard's fields and the step reached. */
export type EventDraft = { step: number; client: boolean; savedAt: string; f: Record<string, any> };
export const EVENT_DRAFT = 'create-event';
