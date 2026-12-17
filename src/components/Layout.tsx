import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { config } from '../config/app';
import { pageSectionKey } from '../lib/routing';
import { IconCar, IconGift, IconHome, IconLogout, IconScan, IconShield, IconTrophy, IconUser, IconLeaf } from './Icons';

const links = [
  { to: '/app/home', label: 'Home', icon: IconHome },
  { to: '/app/scan', label: 'Scan', icon: IconScan },
  { to: '/app/carpool', label: 'Carpool', icon: IconCar },
  { to: '/app/rewards', label: 'Rewards', icon: IconGift },
  { to: '/app/leaderboard', label: 'Leaderboard', icon: IconTrophy },
  { to: '/app/profile', label: 'Profile', icon: IconUser },
];

export default function Layout() {
  const { user, profile, isAdmin, signOut } = useApp();
  const location = useLocation();
  const nav = isAdmin ? [...links, { to: '/app/admin', label: 'Admin', icon: IconShield }] : links;
  const name = profile?.name || user?.displayName || 'Student';
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="hidden md:flex flex-col w-60 shrink-0 p-4 border-r surface sticky top-0 h-screen">
        <NavLink to="/app/home" className="flex items-center gap-2 px-2 py-3 font-extrabold text-lg" style={{ color: 'var(--primary)' }}>
          <IconLeaf size={26} /> {config.appName}
        </NavLink>
        <nav aria-label="Main navigation" className="mt-6 flex flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 px-3 py-3 rounded-xl min-h-11 font-medium ${isActive ? 'text-white' : 'text-muted hover:bg-black/5'}`} style={({ isActive }) => isActive ? { background: 'var(--primary)', color: 'white' } : undefined}><Icon size={20} />{label}</NavLink>)}
        </nav>
        <div className="mt-auto flex items-center gap-2 p-2 rounded-xl surface">
          <Avatar name={name} url={profile?.photoURL} />
          <div className="min-w-0 flex-1"><div className="text-sm font-semibold truncate">{name}</div><div className="text-xs text-muted truncate">{profile?.department || 'Student'}</div></div>
          <button aria-label="Sign out" title="Sign out" className="btn btn-ghost min-h-11 px-2" onClick={() => signOut()}><IconLogout size={18} /></button>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="md:hidden sticky top-0 z-40 surface flex items-center justify-between px-4 py-3 border-b">
          <NavLink to="/app/home" className="flex items-center gap-2 font-extrabold" style={{ color: 'var(--primary)' }}><IconLeaf size={22} /> {config.appName}</NavLink>
          <div className="flex items-center gap-2"><Avatar name={name} url={profile?.photoURL} size={32} /><span className="text-sm font-semibold max-w-28 truncate">{name.split(' ')[0]}</span></div>
        </header>
        <main className="max-w-5xl mx-auto px-4 pb-28 md:pb-10 pt-5 md:pt-8 fadeup" key={pageSectionKey(location.pathname)}>
          <Outlet />
        </main>
      </div>

      <nav aria-label="Main navigation" className="md:hidden fixed bottom-0 inset-x-0 z-40 surface border-t flex justify-around px-1 pt-1 pb-[max(env(safe-area-inset-bottom),6px)]">
        {nav.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 px-1 min-w-[54px] min-h-11 rounded-lg text-[10px] font-semibold ${isActive ? '' : 'text-muted'}`} style={({ isActive }) => isActive ? { color: 'var(--primary)' } : undefined}><Icon size={21} /><span>{label}</span></NavLink>)}
      </nav>
    </div>
  );
}

export function Avatar({ name, url, size = 36 }: { name: string; url?: string; size?: number }) {
  return url ? <img src={url} alt="" width={size} height={size} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
    : <div aria-hidden="true" className="rounded-full flex items-center justify-center font-bold text-white shrink-0" style={{ width: size, height: size, background: 'var(--primary)', fontSize: size * 0.4 }}>{name.slice(0, 1).toUpperCase()}</div>;
}
