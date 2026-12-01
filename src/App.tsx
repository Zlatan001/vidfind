import { useEffect } from 'react';
import { Provider, useApp } from './store';
import { go, useRoute } from './lib/router';
import { DemoBadge, Icon, Logo } from './components/ui';
import { Welcome } from './pages/Welcome';
import { Auth } from './pages/Auth';
import { Home } from './pages/Home';
import { Upload } from './pages/Upload';
import { Analyze } from './pages/Analyze';
import { Result } from './pages/Result';
import { History } from './pages/History';
import { Profile } from './pages/Profile';

const nav = [['/home', 'Home', 'home'], ['/upload', 'Upload', 'upload'], ['/history', 'History', 'history'], ['/profile', 'Profile', 'user']] as const;

function Screens() {
  const { user, ready, recovering } = useApp();
  const route = useRoute();
  const isPublic = route === '/' || route.startsWith('/auth');
  useEffect(() => {
    if (!ready) return;
    if (!user && !isPublic) go('/auth', true);
    else if (user && recovering) go('/profile', true);
    else if (user && isPublic) go('/home', true);
  }, [ready, user, recovering, isPublic]);

  if (!ready) return <div className="boot"><Logo /><span className="spinner" aria-label="Loading" /></div>;
  if (isPublic) return user ? null : route === '/' ? <Welcome /> : <Auth mode={route === '/auth/register' ? 'register' : 'login'} />;
  if (!user) return null;
  const page = route.startsWith('/result/') ? <Result id={route.slice(8)} />
    : route === '/upload' ? <Upload /> : route === '/analyze' ? <Analyze /> : route === '/history' ? <History /> : route === '/profile' ? <Profile /> : <Home />;
  return (
    <div className="shell">
      <header className="topbar"><Logo />{user.demo && <DemoBadge />}</header>
      <nav aria-label="Main">
        <div className="nav-logo"><Logo />{user.demo && <DemoBadge />}</div>
        {nav.map(([path, label, icon]) => <button key={path} aria-current={route === path ? 'page' : undefined} onClick={() => go(path)}><Icon name={icon} />{label}</button>)}
      </nav>
      <main className="content" key={route}>{page}</main>
    </div>
  );
}
export const App = () => <Provider><Screens /></Provider>;
