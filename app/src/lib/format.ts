const D = 86400000;

export const fmtDate = (iso: string | Date) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtTime = (iso: string | Date) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
export const fmtDateTime = (iso: string | Date) => fmtDate(iso) + ' · ' + fmtTime(iso);
export const money = (n: number) => '₹' + n.toLocaleString('en-IN');
export const plural = (n: number, one: string, many?: string) => n + ' ' + (n === 1 ? one : many ?? one + 's');
export const firstName = (name?: string | null) => (name || 'Guest').split(' ')[0];
export const initials = (name?: string | null) => (name || '?').split(' ').filter(Boolean).map(s => s[0]).slice(0, 2).join('').toUpperCase();

export function relDays(iso: string | Date) {
  const d = new Date(iso); const now = new Date();
  const days = Math.round((new Date(d.toDateString()).getTime() - new Date(now.toDateString()).getTime()) / D);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? 'In ' + days + ' days' : Math.abs(days) + ' days ago';
}

export function countdown(iso: string, now = Date.now()) {
  let s = Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  return d ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** yyyy-mm-dd and hh:mm in local time, for the date and time fields. */
export const toDateInput = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toTimeInput = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export function fromInputs(date: string, time: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim()); const t = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m || !t) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +t[1], +t[2]);
  return isNaN(d.getTime()) ? null : d;
}

export const typeEmoji: Record<string, string> = { wedding: '💍', birthday: '🎂', party: '🎉', other: '✨' };

/** Money in the event's currency. INR keeps Indian digit grouping (₹1,00,000). */
export const moneyIn = (n: number, cur?: { code: string; symbol: string } | null) =>
  !cur || cur.code === 'INR' ? money(n) : cur.symbol + Math.round(n).toLocaleString('en-US');
