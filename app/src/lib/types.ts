export type Role = 'host' | 'guest';
export type Rsvp = 'going' | 'maybe' | 'no' | null;
export type Status = 'upcoming' | 'live' | 'past';

export interface UserLite { id: number; name: string; avatar_url: string | null }
export interface Planner { status: 'none' | 'trial' | 'active' | 'expired'; ends_at: string | null; days_left: number }
export interface Me extends UserLite {
  email: string | null; is_guest?: boolean; phone?: string | null; default_privacy: 'everyone' | 'only_me'; theme: 'system' | 'dark' | 'light';
  notify: { uploads: boolean; reveal: boolean; rsvps: boolean; reminders: boolean };
  planner: Planner;
}
export interface Venue { name: string; area: string | null }
export interface Cover { h1?: number; h2?: number; emoji?: string; image_url?: string }
export type Design =
  | { source: 'template'; tpl: string; name: string }
  | { source: 'ai'; tpl: string; name: string; hue: number; emoji: string }
  | { source: 'upload'; image_url: string };

export interface EventCard {
  id: number; type: string; name: string; starts_at: string; ends_at: string | null; venue: Venue | null; cover: Cover;
  status: Status; role: Role; is_client: boolean; client_name: string | null; archived: boolean; plan: 'free' | 'party' | 'wedding';
  my_rsvp: Rsvp; joined: boolean; going_count: number; going_preview: { name: string }[]; photo_count: number;
  reveal_at: string | null; reveal_locked: boolean;
}
export interface EventFull extends EventCard {
  theme: string | null; host: UserLite; paid: boolean; limits: { guests: number | null; uploads_per_guest: number | null };
  reveal_changed_at: string | null;
  invite: { title: string; message: string; design: Design | null; sharing_open: boolean; url: string; token: string; sent: number };
  rsvp_counts?: { going: number; maybe: number; no: number; none: number }; guest_count?: number;
}
export interface Guest { id: number; name: string | null; contact: string | null; rsvp: Rsvp; joined: boolean; on_app: boolean; avatar_url: string | null }
export interface Photo {
  id: number; event_id: number; kind: 'photo' | 'video'; thumb_url: string; url: string; width: number | null; height: number | null;
  privacy: 'everyone' | 'only_me'; mine: boolean; by: UserLite; created_at: string; favourite: boolean; fav_count: number;
  reactions?: Record<string, number>; my_reaction?: string | null; bytes?: number; can_delete?: boolean;
  prev_id?: number | null; next_id?: number | null; event_paid?: boolean;
}
export interface Album {
  data: Photo[]; reveal: { at: string | null; locked: boolean; changed_at: string | null; hidden_count: number };
  my_upload_count: number; upload_limit: number | null;
}
export interface ScheduleItem { id: number; at: string; title: string; minutes: number; game_id: string | null }
export interface MenuItem { id: number; section: string; name: string; tags: string[] }
export interface Task { id: number; phase: 'before' | 'during' | 'after'; title: string; assignee: string | null; due_at: string | null; done: boolean; overdue: boolean; key?: string | null }
export interface Gift { id: number; kind: 'return' | 'received'; name: string; qty: number | null; cost: number | null; from_name: string | null; thanked: boolean }
export interface Plan {
  place_time: { starts_at: string; ends_at: string | null; venue: Venue | null; theme: string | null };
  schedule: ScheduleItem[]; menu: Record<string, MenuItem[]>; tasks: Task[];
  gifts: { returns: Gift[]; received: Gift[]; budget: number };
  settings: { audience: Audience; audience_picked: boolean; type: string; gift_budget: number | null; currency: string };
  custom_games: CustomGame[];
  decor_photos: DecorPhoto[];
  decor_final: { kind: 'idea'; id: string } | { kind: 'photo'; id: number } | null;
}
export type Audience = 'kids' | 'teens' | 'adults' | 'family';
export interface GameIdea { id: string; name: string; cat: string; mins: number; for: Audience[]; types?: string[]; text: string; how: string[]; need: string }
export interface CustomGame { id: number; game_id: string; name: string; details: string | null; link: string | null; mins: number }
export interface GiftIdea { id: string; name: string; emoji: string; price: number; for: Audience[]; types?: string[]; q: string }
export interface Currency { code: string; symbol: string; per_inr: number; amazon: string }
export interface DecorIdea { id: string; title: string; scene: string; pal: string[]; themes: string[]; types?: string[]; text: string }
export interface DecorPhoto { id: number; caption: string | null; url: string; thumb: string }
export interface Catalog {
  themes: { id: string; label: string; emoji: string }[];
  decor: DecorIdea[];
  games: GameIdea[];
  game_cats: { id: string; label: string; emoji: string }[];
  gift_ideas: GiftIdea[];
  currencies: Currency[];
  audiences: { id: Audience; label: string; emoji: string }[];
  tracks: { id: string; title: string; artist: string; bpm: number }[];
  hashtags: Record<string, string[]>;
  venues: Venue[];
  plans: { id: 'party' | 'wedding' | 'planner'; name: string; price: number; per: string; emoji: string; popular?: boolean; features: string[] }[];
  limits: { guests: number; uploadsPerGuest: number };
  emoji: string[];
  invite_templates: InviteTemplate[];
  layouts: { id: string; name: string }[];
  report_reasons: string[];
}
export interface Reel { id: number; layout: string; track: { id: string; title: string; artist: string }; hashtags: string[]; watermark: boolean; photos: Photo[]; created_at: string }
export interface Recap {
  locked: boolean; reveal_at: string | null;
  stats: { photos: number; videos: number; contributors: number; guests_going: number; favourites: number };
  top_photographers: { user: UserLite; count: number }[]; my_photos: number; highlights: Photo[]; paid: boolean;
}

/** One of the catalog's ready-made invite designs (10 per vibe theme). Drawn by components/invite-card.tsx. */
export interface InviteTemplate {
  id: string; theme: string; name: string;
  layout: 'arch' | 'bignum' | 'frame' | 'confetti' | 'photo' | 'ticket' | 'sunburst' | 'wave' | 'polaroid' | 'marquee';
  fonts: { display: string; script: string; body: string };
  deco: string;
  pal: { bg: string; bg2: string; ink: string; ink2: string; accent: string; accent2: string };
}
