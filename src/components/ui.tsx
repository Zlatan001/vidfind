import type { ReactNode } from 'react';
import { ConfirmButton } from './ConfirmButton';
import type { Identification } from '../lib/types';
import { go } from '../lib/router';
import { LOW_CONFIDENCE } from '../lib/config';

const paths = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10', upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 16v4h16v-4',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5M12 7.5V12l3 2', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 8c1-4 4.2-5.5 8-5.5s7 1.5 8 5.5',
  film: 'M4 4h16v16H4zM8 4v16m8-16v16M4 9h4m-4 6h4m8-6h4m-4 6h4', check: 'm5 12.5 4.5 4.5L19 7.5', alert: 'M12 8v5m0 3.5v.1M12 3 2.5 20h19Z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7', arrow: 'M5 12h14m-6-6 6 6-6 6', external: 'M14 4h6v6m0-6-9 9M18 14v6H4V6h6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
};
export const Icon = ({ name, size = 20 }: { name: keyof typeof paths; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
);

export const Logo = () => (
  <span className="logo">
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M3 10V5a2 2 0 0 1 2-2h5M22 3h5a2 2 0 0 1 2 2v5M29 22v5a2 2 0 0 1-2 2h-5M10 29H5a2 2 0 0 1-2-2v-5" fill="none" stroke="#2f7bff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12.5 10.5v11l9.5-5.5Z" fill="#5ee7ff" />
    </svg>
    VID<b>FIND</b>
  </span>
);

/** The viewfinder: VIDFIND's signature frame, used wherever a clip is being looked at. */
export const Viewfinder = ({ children, scanning, className = '' }: { children?: ReactNode; scanning?: boolean; className?: string }) => (
  <div className={`finder ${scanning ? 'scanning' : ''} ${className}`}>
    <i /><i /><i /><i />{scanning && <span className="beam" />}{children}
  </div>
);

export const DemoBadge = () => <span className="badge demo">Demo data</span>;
export const Notice = ({ kind = 'info', children }: { kind?: 'info' | 'error' | 'warn' | 'ok'; children: ReactNode }) => (
  <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}><Icon name={kind === 'ok' ? 'check' : 'alert'} size={18} /><div>{children}</div></div>
);

/** Generated placeholder. Demo posters are abstract art, never real artwork. */
export const Poster = ({ item, small }: { item: Identification; small?: boolean }) => (
  <div className={`poster ${small ? 'small' : ''} ${item.source}`}>
    {item.match?.posterUrl && item.source === 'live'
      ? <img src={item.match.posterUrl} alt={`Poster for ${item.match.title}`} onError={(e) => (e.currentTarget.style.display = 'none')} />
      : <><Icon name="film" size={small ? 20 : 40} />{!small && <span>{item.source === 'demo' && item.match ? 'Sample poster' : 'No poster provided'}</span>}</>}
  </div>
);

export const statusText = (r: Identification) =>
  r.status === 'matched' ? (r.match?.confidence !== undefined && r.match.confidence < LOW_CONFIDENCE ? 'Possible match' : 'Match found')
  : r.status === 'no_match' ? 'No match' : r.status === 'failed' ? 'Failed' : 'In progress';

export const HistoryRow = ({ r, onDelete }: { r: Identification; onDelete?: () => void }) => (
  <li className="row">
    <button className="row-main" onClick={() => go('/result/' + r.id)}>
      <Poster item={r} small />
      <span className="row-text">
        <strong>{r.match?.title ?? r.fileName}</strong>
        <small>{statusText(r)} · {new Date(r.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small>
      </span>
      {r.source === 'demo' && <DemoBadge />}
    </button>
    {onDelete && <ConfirmButton className="icon-btn" question="Delete?" onConfirm={onDelete} label={`Delete ${r.match?.title ?? r.fileName}`}><Icon name="trash" size={18} /></ConfirmButton>}
  </li>
);
