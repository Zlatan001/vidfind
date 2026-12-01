/** One identification run: upload -> processing -> outcome. Demo and live paths never share result data. */
import { demoRecord, DEMO_SAMPLES } from './demo';
import { getIdentification, startIdentification, uploadVideo, supabase } from './supabase';
import type { Identification } from './types';
import { load } from './storage';

export type Input = { kind: 'demo'; key: string } | { kind: 'file'; file: File };
export type Progress = { phase: 'uploading' | 'processing'; upload: number };
/** Remembers finished steps so Retry does not re-upload or start a duplicate job. */
export type Memo = { path?: string; uploaded?: boolean; jobId?: string; demoFailed?: boolean };

const sleep = (ms: number, s: AbortSignal) => new Promise<void>((res, rej) => {
  if (s.aborted) return rej(new DOMException('Cancelled', 'AbortError'));
  const t = setTimeout(res, ms);
  s.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('Cancelled', 'AbortError')); }, { once: true });
});

export async function runJob(input: Input, memo: Memo, signal: AbortSignal, onProgress: (p: Progress) => void): Promise<Identification> {
  if (input.kind === 'demo') {
    const sample = DEMO_SAMPLES.find((s) => s.key === input.key)!;
    for (let i = 0; i <= 20; i++) {
      onProgress({ phase: 'uploading', upload: i / 20 });
      await sleep(90, signal);
      if (sample.outcome === 'error_once' && !memo.demoFailed && i === 12) {
        memo.demoFailed = true;
        throw new Error('Simulated network error: the upload was interrupted. Press Retry.');
      }
    }
    onProgress({ phase: 'processing', upload: 1 });
    await sleep(3600, signal);
    const status = sample.outcome === 'no_match' ? 'no_match' : sample.outcome === 'matched' ? 'matched' : 'no_match';
    return demoRecord(input.key, status, `demo-${Date.now()}`);
  }

  // A real file only ever goes to the real backend. Without one, we stop here.
  if (!supabase) throw new Error('NOT_CONNECTED');

  if (!memo.uploaded) {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw new Error('Your session has expired. Log in again.');
    memo.path ??= `${data.user.id}/${crypto.randomUUID()}.${input.file.name.split('.').pop()!.toLowerCase()}`;
    onProgress({ phase: 'uploading', upload: 0 });
    await uploadVideo(input.file, memo.path, (f) => onProgress({ phase: 'uploading', upload: f }), signal);
    memo.uploaded = true;
  }
  onProgress({ phase: 'processing', upload: 1 });
  memo.jobId ??= await startIdentification(memo.path!, input.file.name, load('region', 'NG'));

  for (let i = 0; i < 100; i++) {
    await sleep(i < 10 ? 2000 : 4000, signal);
    const r = await getIdentification(memo.jobId);
    if (r.status === 'matched' || r.status === 'no_match') return r;
    if (r.status === 'failed') {
      // The server removes a failed clip, so a retry must upload again.
      memo.path = memo.jobId = undefined; memo.uploaded = false;
      throw new Error(r.error ?? 'Analysis failed. Please retry.');
    }
  }
  throw new Error('Analysis is taking longer than expected. Retry to check again, or look in History later.');
}
