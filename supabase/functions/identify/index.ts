import { admin, cors, json, requireUser } from '../_shared/http.ts';
import { identify, providerConfigured } from '../_shared/provider.ts';
import { enrich } from '../_shared/tmdb.ts';

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

async function processClip(id: string, path: string, fileName: string, region: string) {
  const db = admin();
  try {
    const signed = await db.storage.from('clips').createSignedUrl(path, 600);
    if (signed.error) throw signed.error;
    const out = await identify({ requestId: id, videoUrl: signed.data.signedUrl, fileName, region });
    const update = out.status === 'matched'
      ? { status: 'matched', result: await enrich(out.match, out.tmdb, region) }
      : { status: 'no_match' };
    const { error } = await db.from('identifications').update(update).eq('id', id).eq('status', 'processing');
    if (error) throw error;
  } catch (e) {
    console.error('identification failed', id, e);
    await db.from('identifications').update({ status: 'failed', error_message: 'The identification service could not process this clip. Please retry.' }).eq('id', id).eq('status', 'processing');
  } finally {
    await db.storage.from('clips').remove([path]);
  }
}

/** Removes this user's abandoned uploads (cancelled or never submitted). */
async function sweep(userId: string) {
  const db = admin();
  const { data } = await db.storage.from('clips').list(userId, { limit: 100 });
  const old = (data ?? []).filter((f) => f.created_at !== null && Date.now() - Date.parse(f.created_at) > 3_600_000).map((f) => `${userId}/${f.name}`);
  if (old.length) await db.storage.from('clips').remove(old);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const user = await requireUser(req);
  if (!user) return json({ error: 'Please log in again.' }, 401);
  if (!providerConfigured()) return json({ error: 'The identification service is not configured yet.' }, 503);

  const body = await req.json().catch(() => null);
  const path = String(body?.path ?? '');
  const fileName = String(body?.fileName ?? '').slice(0, 255);
  const region = /^[A-Z]{2}$/.test(body?.region) ? body.region : 'NG';
  const [folder, name, extra] = path.split('/');
  if (extra !== undefined || folder !== user.id || !/^[0-9a-f-]{36}\.(mp4|mov)$/.test(name ?? '') || !fileName) return json({ error: 'Invalid upload.' }, 400);

  const db = admin();
  // A repeated request for the same clip returns the same job.
  const existing = await db.from('identifications').select('id').eq('clip_path', path).eq('user_id', user.id).maybeSingle();
  if (existing.data) return json({ id: existing.data.id }, 202);
  const found = await db.storage.from('clips').createSignedUrl(path, 60);
  if (found.error) return json({ error: 'The uploaded clip was not found. Choose it again.' }, 404);

  const { data, error } = await db.rpc('create_identification', { p_user: user.id, p_path: path, p_name: fileName, p_daily_limit: Number(Deno.env.get('DAILY_LIMIT') ?? 10) });
  if (error) {
    if (error.message.includes('DAILY_LIMIT')) { await db.storage.from('clips').remove([path]); return json({ error: 'You have reached today’s search limit. Try again tomorrow.' }, 429); }
    console.error(error);
    return json({ error: 'Could not start the analysis. Please retry.' }, 500);
  }
  const { job_id, is_new } = data[0];
  if (is_new) EdgeRuntime.waitUntil(Promise.all([processClip(job_id, path, fileName, region), sweep(user.id)]));
  return json({ id: job_id }, 202);
});
