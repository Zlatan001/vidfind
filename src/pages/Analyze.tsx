import { useApp } from '../store';
import { go } from '../lib/router';
import { DemoBadge, Icon, Notice, Viewfinder } from '../components/ui';

export function Analyze() {
  const { job, retry, cancel } = useApp();
  if (!job) return <div className="narrow card empty">Nothing is being analysed.<button className="btn primary" onClick={() => go('/upload')}>Upload a clip</button></div>;
  const { phase, upload } = job.progress;
  const pct = Math.round(upload * 100);
  const demo = job.input.kind === 'demo';
  const processing = phase === 'processing';
  const notConnected = job.error === 'NOT_CONNECTED';
  return (
    <div className="narrow center">
      {demo && <p><DemoBadge /> <span className="muted">Simulated run</span></p>}
      <Viewfinder scanning={!job.error} className={`orb ${job.error ? 'failed' : ''}`}>
        {job.error ? <Icon name="alert" size={56} /> : processing ? <div className="bars">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}</div> : <b className="pct">{pct}%</b>}
      </Viewfinder>
      <h1>{job.error ? (processing ? 'Analysis didn’t finish' : 'Upload didn’t finish') : processing ? 'Analysing your clip' : 'Uploading your clip'}</h1>
      {job.error ? (
        <>
          <Notice kind="error">{notConnected ? 'No identification service is connected.' : job.error}</Notice>
          <div className="actions center">{!notConnected && <button className="btn primary" onClick={retry}>Retry</button>}<button className="btn ghost" onClick={cancel}>Choose another clip</button></div>
        </>
      ) : (
        <>
          <div className={`progress ${processing ? 'indeterminate' : ''}`} role="progressbar" aria-label={processing ? 'Analysis in progress' : 'Upload progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={processing ? undefined : pct}><span style={{ width: processing ? undefined : pct + '%' }} /></div>
          <ol className="steps">
            <li className={processing ? 'done' : 'now'}><span>{processing ? <Icon name="check" size={14} /> : 1}</span>Upload</li>
            <li className={processing ? 'now' : ''}><span>2</span>Analyse</li>
            <li><span>3</span>Result</li>
          </ol>
          <button className="btn ghost" onClick={cancel}>{processing ? 'Stop waiting' : 'Cancel upload'}</button>
          {processing && !demo && <p className="muted">If you stop waiting, analysis can still finish and appear in History.</p>}
        </>
      )}
    </div>
  );
}
