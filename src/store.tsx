import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { IS_LIVE } from './lib/config';
import { deleteIdentifications, listIdentifications, supabase } from './lib/supabase';
import { runJob, type Input, type Memo, type Progress } from './lib/jobs';
import { load, save } from './lib/storage';
import { go } from './lib/router';
import type { Identification } from './lib/types';

export type User = { id: string; email: string; name: string; demo: boolean };
export type Job = { input: Input; progress: Progress; error?: string };

function useAppState() {
  const [user, setUser] = useState<User | null>(() => (!IS_LIVE && load('demoUser', false) ? DEMO_USER : null));
  const [ready, setReady] = useState(!IS_LIVE);
  const [recovering, setRecovering] = useState(false);
  const [history, setHistory] = useState<Identification[]>(() => (IS_LIVE ? [] : load('demoHistory', [])));
  const [historyState, setHistoryState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [draft, setDraft] = useState<File | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const memo = useRef<Memo>({});
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email ?? '', name: u.user_metadata?.name || u.email?.split('@')[0] || 'You', demo: false } : null);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') { abort.current?.abort(); setHistory([]); setJob(null); setDraft(null); setRecovering(false); }
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!IS_LIVE) return;
    setHistoryState('loading');
    try { setHistory(await listIdentifications()); setHistoryState('idle'); } catch { setHistoryState('error'); }
  }, []);
  useEffect(() => { if (IS_LIVE && user?.id) void refresh(); }, [user?.id, refresh]);
  useEffect(() => { if (!IS_LIVE) save('demoHistory', history); }, [history]);

  const execute = useCallback(async (input: Input) => {
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    setJob({ input, progress: { phase: 'uploading', upload: 0 } });
    try {
      const result = await runJob(input, memo.current, ctl.signal, (progress) => !ctl.signal.aborted && setJob({ input, progress }));
      if (ctl.signal.aborted) return;
      setHistory((h) => [result, ...h.filter((x) => x.id !== result.id)]);
      setJob(null); setDraft(null);
      go('/result/' + result.id, true);
    } catch (e) {
      if (ctl.signal.aborted) return;
      const error = e instanceof Error ? e.message : 'Something went wrong. Please retry.';
      setJob((j) => (j ? { ...j, error } : j));
    }
  }, []);

  return {
    user, ready, recovering, setRecovering, history, historyState, refresh, draft, setDraft, job,
    start(input: Input) { memo.current = {}; go('/analyze'); void execute(input); },
    retry() { if (job) void execute(job.input); },
    cancel() { abort.current?.abort(); setJob(null); go('/upload', true); },
    async remove(id?: string) {
      if (IS_LIVE) await deleteIdentifications(id);
      setHistory((h) => (id ? h.filter((x) => x.id !== id) : []));
    },
    enterDemo() { save('demoUser', true); setUser(DEMO_USER); go('/home', true); },
    async signOut() {
      if (supabase) await supabase.auth.signOut();
      else { abort.current?.abort(); save('demoUser', false); setJob(null); setDraft(null); setUser(null); }
      go('/', true);
    },
  };
}
const DEMO_USER: User = { id: 'demo', email: '', name: 'Demo user', demo: true };

const Ctx = createContext<ReturnType<typeof useAppState> | null>(null);
export const useApp = () => useContext(Ctx)!;
export function Provider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useAppState()}>{children}</Ctx.Provider>;
}
