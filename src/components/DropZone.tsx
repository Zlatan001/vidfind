import { useRef, useState } from 'react';
import { MAX_UPLOAD_MB } from '../lib/config';
import { validateVideo } from '../lib/validate';
import { Icon, Notice, Viewfinder } from './ui';

export function DropZone({ onFile }: { onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');
  const take = (files: FileList | null) => {
    if (!files?.length) return;
    const problem = files.length > 1 ? 'Choose one clip at a time.' : validateVideo(files[0], MAX_UPLOAD_MB);
    setError(problem ?? '');
    if (!problem) onFile(files[0]);
  };
  return (
    <>
      <Viewfinder className={`drop ${over ? 'over' : ''}`}>
        <div className="drop-body"
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
          <span className="drop-icon"><Icon name="upload" size={28} /></span>
          <h3>Add a video clip</h3>
          <p>MP4 or MOV, up to {MAX_UPLOAD_MB} MB</p>
          <button className="btn primary" onClick={() => input.current?.click()}>Choose video</button>
          <input ref={input} type="file" hidden accept="video/mp4,video/quicktime,.mp4,.mov"
            onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
        </div>
      </Viewfinder>
      {error && <Notice kind="error">{error}</Notice>}
    </>
  );
}
