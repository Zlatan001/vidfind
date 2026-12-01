import { useSyncExternalStore } from 'react';
const subscribe = (cb: () => void) => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb); };
export const useRoute = () => useSyncExternalStore(subscribe, () => location.hash.slice(1) || '/');
export const go = (path: string, replace = false) => {
  if (replace) location.replace('#' + path); else location.hash = path;
  window.scrollTo(0, 0);
};
