import { useRouteError } from 'react-router-dom';
import Logo from '../components/Logo';
import Button from '../components/ui/Button';

export default function RouteErrorPage() {
  const error = useRouteError();
  console.error(error);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo />
      <h1 className="font-display text-3xl font-bold">Something broke on our side</h1>
      <p className="text-fg-muted">
        An unexpected error occurred while showing this page. Reloading usually fixes it.
      </p>
      <div className="flex gap-3">
        <Button onClick={() => window.location.reload()}>Reload page</Button>
        <a href="/"><Button variant="secondary">Back to home</Button></a>
      </div>
    </main>
  );
}