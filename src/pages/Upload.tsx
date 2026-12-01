import { useEffect, useState } from 'react';
import { useApp } from '../store';
import { IS_LIVE } from '../lib/config';
import { DEMO_SAMPLES } from '../lib/demo';
import { formatBytes } from '../lib/validate';
import { DropZone } from '../components/DropZone';
import { DemoBadge, Icon, Notice, Viewfinder } from '../components/ui';

export function Upload() {
  const { draft, setDraft, start, user } = useApp();
  const [url, setUrl] = useState('');
  const [noPreview, setNoPreview] = useState(false);
  const [consent, setConsent] = useState(false);
  useEffect(() => {
    setNoPreview(false); setConsent(false);
    if (!draft) return setUrl('');
    const u = URL.createObjectURL(draft); setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [draft]);

  return (
    <div className="narrow">
      <p className="eyebrow">Upload</p>
      <h1>Identify a clip</h1>
      <p className="lead">Clear scenes with their original sound give an identification service the most to work with.</p>
      {!draft ? <DropZone onFile={setDraft} /> : (
        <div className="card">
          <Viewfinder className="preview">
            {url && !noPreview ? <video src={url} controls playsInline preload="metadata" onError={() => setNoPreview(true)} />
              : <div className="no-preview"><Icon name="film" size={36} /><p>This browser can’t preview the clip. Some MOV codecs only play on certain devices.</p></div>}
          </Viewfinder>
          <div className="file-line"><span><strong>{draft.name}</strong><small>{formatBytes(draft.size)}</small></span><button className="link" onClick={() => setDraft(null)}>Remove</button></div>
          {IS_LIVE ? (
            <>
              <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I may upload this clip, and I agree it will be sent to the identification service for analysis.</label>
              <button className="btn primary block" disabled={!consent} onClick={() => start({ kind: 'file', file: draft })}>Identify video</button>
            </>
          ) : (
            <>
              <Notice kind="warn">No identification service is connected, so VIDFIND can’t identify your clip. It stays on this device. Use a sample below to see how results work.</Notice>
              <button className="btn primary block" disabled>Identify video</button>
            </>
          )}
        </div>
      )}
      {user!.demo && (
        <section className="samples">
          <div className="section-head"><h2>Sample runs</h2><DemoBadge /></div>
          <p className="muted">Simulated with invented titles. No video is uploaded or analysed.</p>
          <div className="sample-grid">
            {DEMO_SAMPLES.map((s) => <button key={s.key} className="card sample" onClick={() => start({ kind: 'demo', key: s.key })}><Icon name="film" /><span><strong>{s.label}</strong><small>{s.hint}</small></span></button>)}
          </div>
        </section>
      )}
    </div>
  );
}
