/**
 * Adapter for the video identification service (see docs/PROVIDER_CONTRACT.md).
 * The service does video processing (frames, audio) and recognition.
 * To use a vendor with a different API, change ONLY this file.
 * There is deliberately no mock or fallback: failures stay failures.
 */
import { normalizeMatch } from './normalize.ts';
import type { Match } from './types.ts';

export type Outcome = { status: 'no_match' } | { status: 'matched'; match: Match; tmdb?: TmdbRef };
export type TmdbRef = { type: 'movie' | 'tv'; id: number; season?: number; episode?: number };

export const providerConfigured = () => Boolean(Deno.env.get('VIDEO_ID_API_URL') && Deno.env.get('VIDEO_ID_API_KEY'));

export async function identify(input: { requestId: string; videoUrl: string; fileName: string; region: string }): Promise<Outcome> {
  const res = await fetch(Deno.env.get('VIDEO_ID_API_URL')!, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${Deno.env.get('VIDEO_ID_API_KEY')}` },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(110_000),
  });
  if (!res.ok) throw new Error(`provider HTTP ${res.status}`);
  const body = await res.json();
  if (body?.status === 'no_match') return { status: 'no_match' };
  if (body?.status !== 'matched') throw new Error('provider returned an unknown status');
  const match = normalizeMatch(body.match);
  if (!match) throw new Error('provider returned a match without a title');
  const t = body.tmdb;
  const tmdb = (t?.type === 'movie' || t?.type === 'tv') && Number.isInteger(t.id) ? t as TmdbRef : undefined;
  return { status: 'matched', match, tmdb };
}
