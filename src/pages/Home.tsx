import { useApp } from '../store';
import { go } from '../lib/router';
import { DropZone } from '../components/DropZone';
import { HistoryRow } from '../components/ui';

export function Home() {
  const { user, history, historyState, refresh, setDraft, job } = useApp();
  const matches = history.filter((r) => r.status === 'matched').length;
  return (
    <>
      <p className="eyebrow">Dashboard</p>
      <h1>Hello, {user!.name.split(' ')[0]}</h1>
      <p className="lead">Add a clip to find out what it’s from.</p>
      {job && <button className="resume card" onClick={() => go('/analyze')}><span className={job.error ? 'dot bad' : 'dot'} />{job.error ? 'Your last upload needs attention' : 'A clip is being analysed'}<b>View</b></button>}
      <div className="split">
        <section>
          <DropZone onFile={(f) => { setDraft(f); go('/upload'); }} />
          {user!.demo && <button className="btn ghost block" onClick={() => go('/upload')}>Try a sample clip</button>}
        </section>
        <section>
          <div className="stats">
            <div className="card"><strong>{history.length}</strong><span>{user!.demo ? 'Demo searches' : 'Recent searches'}</span></div>
            <div className="card"><strong>{matches}</strong><span>{user!.demo ? 'Demo matches' : 'With a match'}</span></div>
          </div>
          <div className="section-head"><h2>Recent</h2>{history.length > 0 && <button className="link" onClick={() => go('/history')}>See all</button>}</div>
          {historyState === 'loading' ? <div className="skeleton" aria-label="Loading history" />
            : historyState === 'error' ? <div className="card empty">Could not load history.<button className="btn ghost" onClick={refresh}>Retry</button></div>
            : history.length ? <ul className="list">{history.slice(0, 4).map((r) => <HistoryRow key={r.id} r={r} />)}</ul>
            : <div className="card empty">Your searches will appear here.</div>}
        </section>
      </div>
    </>
  );
}
