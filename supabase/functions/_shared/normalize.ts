/**
 * Trust boundary for result data. Shared by the web app and the edge function.
 * It only copies what is present: nothing is guessed or filled in.
 */
import type { Match, ViewingLink } from './types.ts';

/** Only these hosts (and their subdomains) may appear as "official" viewing links. Review before launch. */
export const OFFICIAL_HOSTS = [
  'netflix.com', 'primevideo.com', 'disneyplus.com', 'hulu.com', 'max.com', 'hbomax.com', 'tv.apple.com',
  'paramountplus.com', 'peacocktv.com', 'crunchyroll.com', 'showmax.com', 'tubitv.com', 'pluto.tv',
  'mubi.com', 'youtube.com', 'play.google.com', 'themoviedb.org', 'justwatch.com',
];

export function httpsUrl(v: unknown): string | undefined {
  if (typeof v !== 'string') return;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : undefined;
  } catch { return; }
}
export function isOfficialUrl(v: unknown): boolean {
  const href = httpsUrl(v);
  if (!href) return false;
  const host = new URL(href).hostname;
  return OFFICIAL_HOSTS.some((h) => host === h || host.endsWith('.' + h));
}

const str = (v: unknown, max = 300) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const int = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined;
const list = (v: unknown): any[] => Array.isArray(v) ? v.slice(0, 40) : [];

export function normalizeMatch(raw: any): Match | null {
  const title = str(raw?.title);
  if (!title) return null;
  const c = raw.confidence;
  const e = raw.episode;
  const episode = e ? { season: int(e.season, 0, 200), number: int(e.number, 0, 10000), title: str(e.title), airDate: str(e.airDate, 20) } : undefined;
  return {
    title,
    mediaType: ['movie', 'series', 'other'].includes(raw.mediaType) ? raw.mediaType : undefined,
    posterUrl: httpsUrl(raw.posterUrl),
    releaseYear: int(raw.releaseYear, 1870, 2100),
    cast: list(raw.cast).flatMap((p) => { const name = str(p?.name); return name ? [{ name, role: str(p.role) }] : []; }),
    genres: list(raw.genres).flatMap((g) => str(g, 60) ?? []),
    description: str(raw.description, 3000),
    episode: episode && Object.values(episode).some((x) => x !== undefined) ? episode : undefined,
    confidence: typeof c === 'number' && c >= 0 && c <= 1 ? c : undefined,
    links: list(raw.links).flatMap((l): ViewingLink[] => isOfficialUrl(l?.url) && str(l.provider)
      ? [{ provider: str(l.provider, 80)!, url: httpsUrl(l.url)!, kind: ['stream', 'rent', 'buy', 'free', 'info'].includes(l.kind) ? l.kind : 'info', region: str(l.region, 8) }]
      : []),
    attribution: str(raw.attribution),
  };
}
