import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import Logo from '../components/Logo';
import Button from '../components/ui/Button';

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col md:grid md:grid-cols-[16rem_1fr]">
      <aside className="flex items-center justify-between gap-4 border-b border-ink-700 bg-ink-900 p-4 md:flex-col md:items-stretch md:justify-start md:gap-6 md:border-r md:border-b-0 md:p-6">
        <Link to="/app" aria-label="TeamDock dashboard"><Logo /></Link>

        <nav className="hidden flex-1 flex-col gap-1 md:flex">
          <NavLink
            to="/app"
            end={false}
            className={({ isActive }) =>
              `rounded-lg border-l-2 px-3 py-2 transition ${
                isActive
                  ? 'border-brand-500 bg-ink-800 text-fg'
                  : 'border-transparent text-fg-muted hover:bg-ink-800 hover:text-fg'
              }`
            }
          >
            Workspaces
          </NavLink>
        </nav>

        <div className="flex items-center gap-3 md:flex-col md:items-stretch md:border-t md:border-ink-700 md:pt-4">
          <div className="hidden min-w-0 md:block">
            <p className="truncate font-semibold">{user?.displayName}</p>
            <p className="truncate text-sm text-fg-muted">{user?.email}</p>
          </div>
          <Button variant="secondary" className="min-h-10 px-4" onClick={handleSignOut}>
            Sign out
          </Button>
        </div>
      </aside>

      <main className="min-w-0 p-5 md:p-8"><Outlet /></main>
    </div>
  );
}