import { useState } from 'react';
import { useApp } from '../store';
import { go } from '../lib/router';
import { HistoryRow, Notice } from '../components/ui';

const filters = { All: () => true, Matches: (s: string) => s === 'matched', 'No match': (s: string) => s === 'no_match', Failed: (s: string) => s === 'failed' } as const;

export function History() {
  const { history, historyState, refresh, remove } = useApp();
  const [q, setQ] = useState('');
  const [f, setF] = useState<keyof typeof filters>('All');
  const [error, setError] = useState('');
  const shown = history.filter((r) => filters[f](r.status) && `${r.match?.title ?? ''} ${r.fileName}`.toLowerCase().includes(q.toLowerCase()));
  const del = async (id: string) => { setError(''); try { await remove(id); } catch (e: any) { setError(e.message); } };
  return (
    <div className="narrow wide">
      <p className="eyebrow">History</p><h1>Search history</h1>
      <label className="sr-only" htmlFor="q">Search history</label>
      <input id="q" type="search" placeholder="Search by title or file name" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filters">{(Object.keys(filters) as (keyof typeof filters)[]).map((k) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{k}</button>)}</div>
      {error && <Notice kind="error">{error}</Notice>}
      {historyState === 'loading' ? <div className="skeleton tall" aria-label="Loading history" />
        : historyState === 'error' ? <div className="card empty">Could not load your history.<button className="btn ghost" onClick={refresh}>Retry</button></div>
        : shown.length ? <ul className="list">{shown.map((r) => <HistoryRow key={r.id} r={r} onDelete={() => del(r.id)} />)}</ul>
        : <div className="card empty">{history.length ? 'No searches match that filter.' : 'You haven’t searched for anything yet.'}{!history.length && <button className="btn primary" onClick={() => go('/upload')}>Upload a clip</button>}</div>}
    </div>
  );
}
