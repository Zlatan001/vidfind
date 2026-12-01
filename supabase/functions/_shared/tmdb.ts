/**
 * Optional metadata enrichment. Fills only fields the provider left empty, using the
 * exact TMDB id the provider returned (no title searching). Never changes confidence.
 * Check TMDB's current API terms (including commercial use) before enabling.
 */
import { normalizeMatch } from './normalize.ts';
import type { Match } from './types.ts';
import type { TmdbRef } from './provider.ts';

export async function enrich(match: Match, ref: TmdbRef | undefined, region: string): Promise<Match> {
  const token = Deno.env.get('TMDB_READ_TOKEN');
  if (!token || !ref) return match;
  const get = async (path: string) => {
    const r = await fetch(`https://api.themoviedb.org/3/${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) throw new Error(`TMDB ${r.status}`);
    return r.json();
  };
  try {
    const d = await get(`${ref.type}/${ref.id}?append_to_response=credits,watch/providers`);
    const season = Number.isInteger(ref.season) ? ref.season : match.episode?.season;
    const number = Number.isInteger(ref.episode) ? ref.episode : match.episode?.number;
    const ep = ref.type === 'tv' && season !== undefined && number !== undefined
      ? await get(`tv/${ref.id}/season/${season}/episode/${number}`).catch(() => null) : null;
    const date: string = d.release_date || d.first_air_date || '';
    const watch = d['watch/providers']?.results?.[region]?.link;
    const links = match.links.length || !watch ? match.links : [{ provider: 'Where to watch (TMDB)', url: watch, kind: 'info', region }];
    return normalizeMatch({
      ...match,
      mediaType: match.mediaType ?? (ref.type === 'tv' ? 'series' : 'movie'),
      posterUrl: match.posterUrl ?? (d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : undefined),
      releaseYear: match.releaseYear ?? (date ? Number(date.slice(0, 4)) : undefined),
      cast: match.cast.length ? match.cast : (d.credits?.cast ?? []).slice(0, 12).map((c: any) => ({ name: c.name, role: c.character })),
      genres: match.genres.length ? match.genres : (d.genres ?? []).map((g: any) => g.name),
      description: match.description ?? d.overview,
      episode: ref.type === 'tv' && (season !== undefined || number !== undefined)
        ? { season, number, title: match.episode?.title ?? ep?.name, airDate: match.episode?.airDate ?? ep?.air_date } : match.episode,
      links,
      attribution: 'Some details from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Viewing availability data by JustWatch.',
    }) ?? match;
  } catch (e) {
    console.error('enrichment skipped', e);
    return match;
  }
}
