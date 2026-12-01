import { useState } from 'react';
import { useApp } from '../store';
import { go } from '../lib/router';
import { IS_LIVE } from '../lib/config';
import { Icon, Logo, Viewfinder } from '../components/ui';

const slides = [
  { tag: 'Welcome', title: 'Seen a clip? Find out what it’s from.', text: 'VIDFIND is built to identify films and shows from a short video, not only the music in it.', icon: 'search' as const },
  { tag: 'How it works', title: 'Upload an MP4 or MOV.', text: 'Choose a clip from your phone or computer and follow its progress while it is analysed.', icon: 'upload' as const },
  { tag: 'Honest results', title: 'No match means no guess.', text: 'Results show the confidence reported by the identification service. Missing details stay blank, and sample data is always labelled.', icon: 'check' as const },
];

export function Welcome() {
  const [i, setI] = useState(0);
  const { enterDemo } = useApp();
  const s = slides[i];
  return (
    <main className="welcome">
      <header><Logo /><button className="link" onClick={() => go('/auth')}>Log in</button></header>
      <section>
        <Viewfinder scanning className="hero"><div className="hero-glyph" key={i}><Icon name={s.icon} size={64} /></div></Viewfinder>
        <div className="hero-copy" aria-live="polite">
          <p className="eyebrow">{s.tag}</p>
          <h1 key={i}>{s.title}</h1>
          <p className="lead">{s.text}</p>
          <div className="dots">{slides.map((x, n) => <button key={x.tag} aria-label={`Step ${n + 1}`} aria-current={n === i} onClick={() => setI(n)} />)}</div>
          <div className="actions">
            {i < slides.length - 1
              ? <button className="btn primary" onClick={() => setI(i + 1)}>Next <Icon name="arrow" size={18} /></button>
              : <button className="btn primary" onClick={() => go('/auth/register')}>Create account</button>}
            {IS_LIVE
              ? <button className="btn ghost" onClick={() => go('/auth')}>I have an account</button>
              : <button className="btn ghost" onClick={enterDemo}>Explore the demo</button>}
          </div>
        </div>
      </section>
    </main>
  );
}
