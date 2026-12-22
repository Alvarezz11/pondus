import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import { Calendar, Chart, Dumbbell, Home as HomeIcon, Logo, Settings } from './components/Icons.jsx';
import { APP_NAME } from './config.js';
import { t } from './i18n.js';
import Login from './pages/Login.jsx';
import InstallGate, { shouldShowInstallGate } from './components/InstallGate.jsx';
import Home from './pages/Home.jsx';
import Exercises from './pages/Exercises.jsx';
import ExerciseDetail from './pages/ExerciseDetail.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import Stats from './pages/Stats.jsx';
import Profile from './pages/Profile.jsx';
import Logros from './pages/Logros.jsx';
import Tecnica, { TecnicaDetalle } from './pages/Tecnica.jsx';
import GymPrompt from './components/GymPrompt.jsx';

function useHashRoute() {
  const get = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => { setRoute(get()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

const TABS = [
  { href: '#/', label: 'Inicio', icon: HomeIcon, match: (r) => r === '/' },
  { href: '#/ejercicios', label: 'Ejercicios', icon: Dumbbell, match: (r) => r.startsWith('/ejercicios') || r.startsWith('/tecnica') },
  { href: '#/calendario', label: 'Calendario', icon: Calendar, match: (r) => r.startsWith('/calendario') },
  { href: '#/stats', label: 'Stats', icon: Chart, match: (r) => r.startsWith('/stats') },
  { href: '#/perfil', label: 'Ajustes', icon: Settings, match: (r) => r.startsWith('/perfil') },
];

export default function App() {
  const { user } = useStore();
  const route = useHashRoute();
  const [gate] = useState(shouldShowInstallGate);

  if (gate) return <InstallGate />;

  if (user === undefined) return <div className="spinner" style={{ marginTop: '40vh' }} />;
  if (!user) return <Login />;

  let page;
  const exMatch = route.match(/^\/ejercicios\/(\d+)$/);
  if (exMatch) page = <ExerciseDetail id={Number(exMatch[1])} />;
  else if (route.startsWith('/ejercicios')) page = <Exercises />;
  else if (route.startsWith('/calendario')) page = <CalendarPage />;
  else if (route.startsWith('/stats')) page = <Stats />;
  else if (/^\/tecnica\/[a-z0-9-]+$/.test(route)) page = <TecnicaDetalle id={route.slice(9)} />;
  else if (route.startsWith('/tecnica')) page = <Tecnica />;
  else if (route.startsWith('/logros')) page = <Logros />;
  else if (route.startsWith('/perfil')) page = <Profile />;
  else page = <Home />;

  return (
    <div className="app">
      <aside className="side">
        <div className="side-brand"><span className="logo-sm"><Logo /></span><b>{APP_NAME}</b></div>
        <nav>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return <a key={tab.href} href={tab.href} className={tab.match(route) ? 'active' : ''}><Icon />{t(tab.label)}</a>;
          })}
        </nav>
        <a className="side-user" href="#/perfil">
          <span className="avatar">{user.display_name.charAt(0).toUpperCase()}</span>
          <span className="grow"><span className="ellipsis" style={{ display: 'block', fontWeight: 600 }}>{user.display_name}</span><span className="small muted">@{user.username}</span></span>
        </a>
      </aside>
      <main key={route}>{page}</main>
      <GymPrompt />
      <nav className="tabbar">
        <div className="tabbar-inner">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return <a key={tab.href} href={tab.href} className={tab.match(route) ? 'active' : ''}><Icon />{t(tab.label)}</a>;
          })}
        </div>
      </nav>
    </div>
  );
}
