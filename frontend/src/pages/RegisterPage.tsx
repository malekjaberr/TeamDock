import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { useAuth } from '../auth/useAuth';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

function passwordProblem(password: string): string | undefined {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[a-z]/.test(password)) return 'Add a lowercase letter.';
  if (!/[A-Z]/.test(password)) return 'Add an uppercase letter.';
  if (!/[0-9]/.test(password)) return 'Add a digit.';
  return undefined;
}

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const localPasswordError = touched ? passwordProblem(password) : undefined;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (passwordProblem(password)) return;

    setError(null);
    setLoading(true);
    try {
      await signUp(displayName.trim(), email.trim(), password);
      navigate('/app', { replace: true });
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
        <h1 className="font-display text-3xl font-bold">Create your account</h1>
        <p className="text-fg-muted">Start organizing your team's work in minutes.</p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        {banner && <Alert>{banner}</Alert>}
        <Input
          label="Display name"
          autoComplete="name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          error={fieldError(error, 'displayName')}
          maxLength={100}
          required
        />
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
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={localPasswordError ?? fieldError(error, 'password')}
          required
        />
        <p className="-mt-3 text-sm text-fg-muted">
          At least 8 characters with an uppercase letter, a lowercase letter and a digit.
        </p>
        <Button type="submit" loading={loading} disabled={!displayName || !email || !password}>
          Create account
        </Button>
      </form>

      <p className="text-center text-fg-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-400 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}