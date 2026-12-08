import type { EventFull } from '@/lib/types';
export type TabProps = { e: EventFull; reload: () => Promise<unknown>; setEvent: (e: EventFull) => void; go: (tab: string) => void };
