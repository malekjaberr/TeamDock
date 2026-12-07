import { Link, Outlet } from 'react-router-dom';
import Logo from '../components/Logo';

const points = [
  'Separate workspaces for every team',
  'Roles that apply per workspace',
  'Projects, tasks and comments in one place',
];

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-linear-to-br from-brand-700 via-ink-900 to-ink-950 p-12 lg:flex">
        <Link to="/" aria-label="TeamDock home"><Logo /></Link>
        <div className="flex flex-col gap-6">
          <h2 className="max-w-sm font-display text-4xl font-bold leading-tight">
            Dock your team's work in one place.
          </h2>
          <ul className="flex flex-col gap-3 text-fg/80">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span aria-hidden="true" className="size-2 rounded-full bg-accent-500" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-fg/60">Built with .NET 10 and React</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-md flex-col gap-8">
          <Link to="/" className="lg:hidden" aria-label="TeamDock home"><Logo /></Link>
          <Outlet />
        </div>
      </main>
    </div>
  );
}