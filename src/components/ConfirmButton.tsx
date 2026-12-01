import { useState, type ReactNode } from 'react';
/** Two-step confirmation in the page (browser pop-ups can be blocked in embedded views). */
export function ConfirmButton({ children, question, onConfirm, className, label, disabled }: { children: ReactNode; question: string; onConfirm: () => void; className: string; label?: string; disabled?: boolean }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className={className} aria-label={label} disabled={disabled} onClick={() => setAsking(true)}>{children}</button>;
  return (
    <span className="confirm" role="alertdialog" aria-label={question}>
      <span>{question}</span>
      <button type="button" className="btn danger" onClick={() => { setAsking(false); onConfirm(); }}>Yes, delete</button>
      <button type="button" className="btn ghost" autoFocus onClick={() => setAsking(false)}>Keep</button>
    </span>
  );
}
