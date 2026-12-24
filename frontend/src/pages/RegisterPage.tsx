import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { useAuth } from '../auth/useAuth';
import FormHeading from '../components/FormHeading';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import PasswordField from '../components/ui/PasswordField';
import PasswordRules from '../components/ui/PasswordRules';
import { meetsPasswordRules } from '../lib/passwordRules';
import { t } from '../lib/i18n';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const { state } = useLocation();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const register = useMutation({ mutationFn: () => signUp(displayName.trim(), email.trim(), password) });
  const banner = register.error ? bannerMessage(register.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    register.mutate();
  }

  return (
    <>
      <FormHeading title={t('Create your account')}>{t('Your first workspace is a minute away.')}</FormHeading>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {banner && <Alert>{banner}</Alert>}
        <Input
          label={t('Name')} autoComplete="name" maxLength={100} required
          hint={t('Teammates see this name.')}
          value={displayName} onChange={(e) => setDisplayName(e.target.value)}
          error={fieldError(register.error, 'displayName')}
        />
        <Input
          label={t('Email')} type="email" autoComplete="email" required
          value={email} onChange={(e) => setEmail(e.target.value)}
          error={fieldError(register.error, 'email')}
        />
        <PasswordField
          label={t('Password')} autoComplete="new-password" required
          value={password} onChange={(e) => setPassword(e.target.value)}
          error={fieldError(register.error, 'password')}
        />
        <PasswordRules password={password} />
        <Button
          type="submit" loading={register.isPending}
          disabled={!displayName.trim() || !email || !meetsPasswordRules(password)}
        >
          {t('Create account')}
        </Button>
      </form>

      <p className="text-fg-muted">
        {t('Already have an account?')}{' '}
        <Link to="/login" state={state} className="font-medium text-fg underline underline-offset-4">{t('Sign in')}</Link>
      </p>
    </>
  );
}
