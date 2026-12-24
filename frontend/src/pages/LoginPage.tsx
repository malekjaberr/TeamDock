import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import type { FromState } from '../auth/RouteGuards';
import { useAuth } from '../auth/useAuth';
import FormHeading from '../components/FormHeading';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import PasswordField from '../components/ui/PasswordField';
import { t } from '../lib/i18n';

export default function LoginPage() {
  const { signIn } = useAuth();
  const { state } = useLocation();
  const invited = (state as FromState)?.from?.startsWith('/app/invitations');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // On success the GuestOnly guard sends the user to where they were going.
  const login = useMutation({ mutationFn: () => signIn(email.trim(), password) });
  const banner = login.error ? bannerMessage(login.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    login.mutate();
  }

  return (
    <>
      <FormHeading title={t('Sign in')}>
        {invited ? t('Sign in with the invited email address to see your invitation.') : t('Good to see you again.')}
      </FormHeading>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {banner && <Alert>{banner}</Alert>}
        <Input
          label={t('Email')} type="email" autoComplete="email" required
          value={email} onChange={(e) => setEmail(e.target.value)}
          error={fieldError(login.error, 'email')}
        />
        <PasswordField
          label={t('Password')} autoComplete="current-password" required
          value={password} onChange={(e) => setPassword(e.target.value)}
          error={fieldError(login.error, 'password')}
        />
        <Link to="/forgot-password" className="self-end text-sm text-fg-muted hover:text-fg hover:underline">
          {t('Forgot your password?')}
        </Link>
        <Button type="submit" loading={login.isPending} disabled={!email || !password}>{t('Sign in')}</Button>
      </form>

      <p className="text-fg-muted">
        {t('New to TeamDock?')}{' '}
        <Link to="/register" state={state} className="font-medium text-fg underline underline-offset-4">{t('Create an account')}</Link>
      </p>
    </>
  );
}
