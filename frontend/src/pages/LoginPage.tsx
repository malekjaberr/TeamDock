import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { useAuth } from '../auth/useAuth';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  const banner = error ? bannerMessage(error) : undefined;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold">Welcome back</h1>
        <p className="text-fg-muted">Sign in to continue to your workspaces.</p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        {banner && <Alert>{banner}</Alert>}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError(error, 'email')}
          required
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldError(error, 'password')}
          required
        />
        <Button type="submit" loading={loading} disabled={!email || !password}>
          Sign in
        </Button>
      </form>

      <p className="text-center text-fg-muted">
        New to TeamDock?{' '}
        <Link to="/register" className="font-semibold text-brand-400 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}