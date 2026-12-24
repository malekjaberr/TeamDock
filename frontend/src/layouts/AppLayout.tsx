import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMyInvitations } from '../api/members';
import { getWorkspaces } from '../api/workspaces';
import { useAuth } from '../auth/useAuth';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import SearchDialog from '../components/SearchDialog';
import Avatar from '../components/ui/Avatar';
import Flag from '../components/ui/Flag';
import Icon from '../components/ui/Icon';
import type { IconName } from '../components/ui/Icon';
import IconButton from '../components/ui/IconButton';
import Popover from '../components/ui/Popover';
import { isArabic, setLang, t } from '../lib/i18n';
import { setTheme, useTheme } from '../lib/theme';

const links: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/app', label: t('Home'), icon: 'home', end: true },
  { to: '/app/tasks', label: t('My tasks'), icon: 'tasks' },
  { to: '/app/calendar', label: t('Calendar'), icon: 'calendar' },
  { to: '/app/invitations', label: t('Invitations'), icon: 'mail' },
];

const itemClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-9 items-center gap-3 rounded-control px-3 transition-colors ${
    isActive ? 'bg-raised font-medium text-fg' : 'text-fg-muted hover:bg-raised/60 hover:text-fg'
  }`;

const menuItem =
  'flex min-h-9 w-full items-center gap-3 rounded-md px-3 text-start text-fg-muted transition-colors hover:bg-raised hover:text-fg';

function UserMenu({ onNavigate }: { onNavigate: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();

  return (
    <Popover
      align="start"
      side="top"
      trigger={(props) => (
        <button type="button" {...props} className="flex w-full items-center gap-3 rounded-control p-2 text-start transition-colors hover:bg-raised">
          <Avatar name={user?.displayName ?? ''} />
          <span className="min-w-0 flex-1">
            <span dir="auto" className="block truncate font-medium">{user?.displayName}</span>
            <span className="block truncate text-xs text-fg-muted">{user?.email}</span>
          </span>
          <Icon name="settings" size={16} className="text-fg-muted" />
        </button>
      )}
    >
      {(close) => (
        <div className="p-1.5">
          <Link to="/app/settings" className={menuItem} onClick={() => { close(); onNavigate(); }}>
            <Icon name="settings" /> {' '}{t('Settings')}
          </Link>
          <button type="button" className={menuItem} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {theme === 'dark' ? t('Light theme') : t('Dark theme')}
          </button>
          <button type="button" lang={isArabic ? 'en' : 'ar'} className={menuItem} onClick={() => setLang(isArabic ? 'en' : 'ar')}>
            <Icon name="language" /> {isArabic ? 'English' : 'العربية'}
          </button>
          <button
            type="button"
            className={menuItem}
            onClick={() => { navigate('/', { replace: true }); signOut(); }}
          >
            <Icon name="signout" /> {' '}{t('Sign out')}
          </button>
        </div>
      )}
    </Popover>
  );
}

function Sidebar({ onNavigate, onSearch }: { onNavigate: () => void; onSearch: () => void }) {
  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });
  const invitations = useQuery({ queryKey: ['my-invitations', null], queryFn: () => getMyInvitations(null) });
  const active = workspaces.data?.filter((w) => !w.isArchived) ?? [];
  const invited = invitations.data?.length ?? 0;

  return (
    <div className="flex h-full flex-col gap-5 p-3">
      <button
        type="button"
        onClick={onSearch}
        className="flex min-h-9 items-center gap-3 rounded-control border border-line bg-canvas px-3 text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
      >
        <Icon name="search" size={16} />
        <span className="flex-1 text-start">{t('Search')}</span>
        <kbd className="hidden font-sans text-xs md:block">Ctrl K</kbd>
      </button>

      <nav aria-label={t('Main')} className="flex flex-col gap-0.5">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className={itemClass} onClick={onNavigate}>
            <Icon name={l.icon} />
            <span className="flex-1">{l.label}</span>
            {l.to === '/app/invitations' && invited > 0 && (
              <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-white">{invited}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <nav aria-label={t('Workspaces')} className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        <h2 className="px-3 pb-1 text-sm text-fg-muted">{t('Workspaces')}</h2>
        {active.map((w) => (
          <NavLink key={w.id} to={`/app/workspaces/${w.id}`} className={itemClass} onClick={onNavigate}>
            <Flag id={w.id} size={18} />
            <span dir="auto" className="truncate">{w.name}</span>
          </NavLink>
        ))}
        {workspaces.data && active.length === 0 && (
          <p className="px-3 text-sm text-fg-muted">{t('Create a workspace on the home page.')}</p>
        )}
      </nav>

      <div className="border-t border-line pt-3">
        <UserMenu onNavigate={onNavigate} />
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [searching, setSearching] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const closeDrawer = () => drawer.current?.close();
  const openSearch = () => { closeDrawer(); setSearching(true); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded-control bg-panel px-4 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:start-3">
        {t('Skip to content')}
      </a>

      <aside className="sticky top-0 z-10 hidden h-dvh flex-col border-e border-line bg-panel md:flex">
        <div className="flex items-center justify-between ps-5 pe-3 pt-4">
          <Link to="/app" aria-label={t('TeamDock home')}><Logo size={28} /></Link>
          <NotificationBell align="start" />
        </div>
        <div className="min-h-0 flex-1">
          <Sidebar onNavigate={closeDrawer} onSearch={openSearch} />
        </div>
      </aside>

      <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-panel px-2 py-1.5 md:hidden">
        <IconButton icon="menu" label={t('Open menu')} onClick={() => drawer.current?.showModal()} />
        <Link to="/app" aria-label={t('TeamDock home')} className="flex-1"><Logo size={26} /></Link>
        <IconButton icon="search" label={t('Search')} onClick={openSearch} />
        <NotificationBell />
      </header>
      <dialog
        ref={drawer}
        aria-label={t('Menu')}
        onMouseDown={(e) => e.target === drawer.current && closeDrawer()}
        className="my-0 ms-0 me-auto h-dvh max-h-none w-72 border-e border-line bg-panel p-0 text-fg"
      >
        <Sidebar onNavigate={closeDrawer} onSearch={openSearch} />
      </dialog>

      <main id="main" className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 md:px-8 md:py-8">
        <Outlet />
      </main>

      <SearchDialog open={searching} onClose={() => setSearching(false)} />
      <ScrollRestoration />
    </div>
  );
}
