/** Only paths inside the app, so a crafted link can't send someone to another site after login. */
export function safeNext(n?: string | string[]) {
  const v = Array.isArray(n) ? n[0] : n;
  return v && v.startsWith('/') && !v.startsWith('//') ? v : null;
}
