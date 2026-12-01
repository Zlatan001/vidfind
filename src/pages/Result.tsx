import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { go } from '../lib/router';
import { getIdentification } from '../lib/supabase';
import { IS_LIVE, LOW_CONFIDENCE } from '../lib/config';
import { isOfficialUrl } from '../lib/normalize';
import { DemoBadge, Icon, Notice, Poster, statusText } from '../components/ui';
import type { Identification } from '../lib/types';

const Missing = () => <span className="missing">Not provided</span>;

export function Result({ id }: { id: string }) {
  const { history, refresh } = useApp();
  const cached = history.find((r) => r.id === id);
  const [fetched, setFetched] = useState<Identification | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (cached || !IS_LIVE) return;
    setFailed(false); getIdentification(id).then(setFetched).catch(() => setFailed(true));
  }, [id, cached, attempt]);
  const r = cached ?? (fetched?.id === id ? fetched : null);

  if (!r) {
    if (IS_LIVE && !failed) return <div className="skeleton tall" aria-label="Loading result" />;
    return <div className="narrow card empty">This result couldn’t be found.{IS_LIVE && <button className="btn ghost" onClick={() => setAttempt(attempt + 1)}>Retry</button>}<button className="btn primary" onClick={() => go('/history')}>Go to history</button></div>;
  }
  const demoBanner = r.source === 'demo' && <Notice kind="warn"><strong>Demo data.</strong> This is an invented example. Your video was not analysed.</Notice>;

  if (r.status !== 'matched' || !r.match) {
    const pending = r.status === 'uploading' || r.status === 'processing';
    return (
      <div className="narrow center">
        {demoBanner}
        <div className="big-icon"><Icon name={pending ? 'history' : r.status === 'failed' ? 'alert' : 'search'} size={44} /></div>
        <h1>{pending ? 'Still processing' : r.status === 'failed' ? 'Analysis failed' : 'No match found'}</h1>
        <p className="lead">{pending ? 'This clip does not have a result yet.' : r.status === 'failed' ? r.error ?? 'Upload the clip again to retry.' : 'The clip couldn’t be identified. Try a longer or clearer scene. VIDFIND won’t guess.'}</p>
        <div className="actions center">{pending && <button className="btn ghost" onClick={refresh}>Check again</button>}<button className="btn primary" onClick={() => go('/upload')}>Try another clip</button></div>
      </div>
    );
  }

  const m = r.match;
  const links = m.links.filter((l) => isOfficialUrl(l.url));
  const low = m.confidence !== undefined && m.confidence < LOW_CONFIDENCE;
  const pct = m.confidence === undefined ? null : Math.floor(m.confidence * 100);
  const ep = m.episode;
  return (
    <article>
      {demoBanner}
      <div className="result">
        <Poster item={r} />
        <div>
          <p className="chips"><span className={`badge ${low ? 'warn' : 'ok'}`}>{statusText(r)}</span>{r.source === 'demo' ? <DemoBadge /> : <span className="badge">Service result</span>}</p>
          <h1>{m.title}</h1>
          <p className="meta">{m.releaseYear ?? 'Year not provided'}{m.mediaType && ` · ${m.mediaType[0].toUpperCase() + m.mediaType.slice(1)}`}</p>
          <p className="chips">{m.genres.length ? m.genres.map((g) => <span className="chip" key={g}>{g}</span>) : <><span className="muted">Genre:</span> <Missing /></>}</p>
          <div className={`confidence card ${low ? 'low' : ''}`}>
            <div><span>{r.source === 'demo' ? 'Sample confidence score' : 'Confidence score'}</span><strong>{pct === null ? <Missing /> : pct + '%'}</strong></div>
            {pct !== null && <div className="progress" role="meter" aria-label="Confidence" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: pct + '%' }} /></div>}
            {low && <small>Low confidence. This may not be the right title, so check it before relying on it.</small>}
          </div>
        </div>
      </div>
      <div className="split">
        <section>
          <h2>Description</h2><p>{m.description ?? <Missing />}</p>
          <h2>Actors and artists</h2>
          {m.cast.length ? <ul className="cast">{m.cast.map((p, i) => <li key={i} className="card"><span>{p.name.split(' ').map((w) => w[0]).slice(-2).join('')}</span><div><strong>{p.name}</strong>{p.role && <small>{p.role}</small>}</div></li>)}</ul> : <Missing />}
        </section>
        <section>
          <h2>Episode information</h2>
          {ep ? <dl className="card">
            <div><dt>Season</dt><dd>{ep.season ?? <Missing />}</dd></div><div><dt>Episode</dt><dd>{ep.number ?? <Missing />}</dd></div>
            <div><dt>Episode title</dt><dd>{ep.title ?? <Missing />}</dd></div>{ep.airDate && <div><dt>Air date</dt><dd>{ep.airDate}</dd></div>}
          </dl> : <p className="muted">{m.mediaType === 'movie' ? 'Not applicable to a film.' : 'Not provided'}</p>}
          <h2>Official viewing links</h2>
          {r.source === 'demo' ? <div className="card empty">Sample titles don’t exist, so there are no viewing links.</div>
            : links.length ? <ul className="links">{links.map((l) => <li key={l.url + l.kind}><a className="card" href={l.url} target="_blank" rel="noopener noreferrer"><span><strong>{l.provider}</strong><small>{l.kind === 'info' ? 'Where to watch' : l.kind}{l.region && ` · ${l.region}`}</small></span><Icon name="external" size={18} /></a></li>)}</ul>
            : <div className="card empty">No official viewing link is available.</div>}
          {m.attribution && <p className="muted small">{m.attribution}</p>}
        </section>
      </div>
      <p className="muted small">File: {r.fileName}</p>
      <button className="btn primary" onClick={() => go('/upload')}>Identify another clip</button>
    </article>
  );
}
