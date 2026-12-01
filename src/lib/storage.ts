/** Demo-mode persistence only. Live history lives in Supabase. */
export function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('vidfind:' + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem('vidfind:' + key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
