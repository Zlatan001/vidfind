import { createClient } from '@supabase/supabase-js';
import * as tus from 'tus-js-client';
import { IS_LIVE, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';
import { contentTypeFor } from './validate';
import { normalizeMatch } from './normalize';
import type { Identification } from './types';

export const supabase = IS_LIVE ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: 'pkce' } }) : null;
const db = () => { if (!supabase) throw new Error('Supabase is not configured.'); return supabase; };

const fromRow = (r: any): Identification => {
  const match = r.status === 'matched' ? normalizeMatch(r.result) ?? undefined : undefined;
  return { id: r.id, source: 'live', fileName: r.file_name, createdAt: r.created_at,
    status: r.status === 'matched' && !match ? 'failed' : r.status, match, error: r.error_message ?? undefined };
};

export async function uploadVideo(file: File, path: string, onProgress: (f: number) => void, signal: AbortSignal) {
  const { data } = await db().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your session has expired. Log in again.');
  const host = SUPABASE_URL.replace('.supabase.co', '.storage.supabase.co');
  await new Promise<void>((resolve, reject) => {
    const up = new tus.Upload(file, {
      endpoint: `${host}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000],
      chunkSize: 6 * 1024 * 1024, // required by Supabase
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      headers: { authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY },
      // Each attempt has its own object path, so never resume onto another path.
      fingerprint: async () => `vidfind:${path}`,
      metadata: { bucketName: 'clips', objectName: path, contentType: contentTypeFor(file.name), cacheControl: '3600' },
      onProgress: (sent, total) => onProgress(total ? sent / total : 0),
      onError: () => reject(new Error('The upload was interrupted. Check your connection and retry.')),
      onSuccess: () => resolve(),
    });
    signal.addEventListener('abort', () => { void up.abort(); reject(new DOMException('Cancelled', 'AbortError')); }, { once: true });
    up.start();
  });
}

export async function startIdentification(path: string, fileName: string, region: string): Promise<string> {
  const { data, error } = await db().functions.invoke('identify', { body: { path, fileName, region } });
  if (error) {
    const body = await (error as any).context?.json?.().catch(() => null);
    throw new Error(body?.error ?? 'Could not reach the identification service. Please retry.');
  }
  return data.id;
}

export async function getIdentification(id: string) {
  const { data, error } = await db().from('identifications').select('*').eq('id', id).single();
  if (error) throw new Error('Could not load this result.');
  return fromRow(data);
}
export async function listIdentifications() {
  const { data, error } = await db().from('identifications').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) throw new Error('Could not load your history.');
  return data.map(fromRow);
}
export async function deleteIdentifications(id?: string) {
  const q = db().from('identifications').delete();
  const { error } = await (id ? q.eq('id', id) : q.not('id', 'is', null));
  if (error) throw new Error('Could not delete. Please retry.');
}
