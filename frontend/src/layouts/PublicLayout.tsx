import { Link, Outlet } from 'react-router-dom';
import Logo from '../components/Logo';
import Button from '../components/ui/Button';
import ApiStatus from '../components/ApiStatus';
import { useAuth } from '../auth/useAuth';

export default function PublicLayout() {
    const { isAuthenticated } = useAuth();

    return (
        <div className="flex min-h-screen flex-col">
            <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
                <Link to="/" aria-label="TeamDock home"><Logo /></Link>
                <nav className="flex items-center gap-6">
                    <a href="/#features" className="hidden text-fg-muted transition hover:text-fg sm:block">Features</a>
                    <a href="/#how" className="hidden text-fg-muted transition hover:text-fg sm:block">How it works</a>
                    <Link to={isAuthenticated ? '/app' : '/login'}>
                        <Button variant="secondary" className="min-h-10 px-5">
                            {isAuthenticated ? 'Open app' : 'Sign in'}
                        </Button>
                    </Link>
                </nav>
            </header>

            <main className="flex-1 pb-10"><Outlet /></main>

            <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-8 text-sm text-fg-muted">
                <Logo size={24} />
                <ApiStatus />
            </footer>
        </div>
    );
}