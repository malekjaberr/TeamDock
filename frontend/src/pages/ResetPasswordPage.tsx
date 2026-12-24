import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { resetPassword } from '../api/auth';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { useAuth } from '../auth/useAuth';
import FormHeading from '../components/FormHeading';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import PasswordField from '../components/ui/PasswordField';
import PasswordRules from '../components/ui/PasswordRules';
import { meetsPasswordRules } from '../lib/passwordRules';
import { useHashToken } from '../lib/useHashToken';
import { t } from '../lib/i18n';

export default function ResetPasswordPage() {
  const token = useHashToken();
  const { signOut } = useAuth();
  const [password, setPassword] = useState('');

  const reset = useMutation({
    mutationFn: () => resetPassword(token!, password),
    onSuccess: signOut, // the server ended every session of the account
  });
  const banner = reset.error ? bannerMessage(reset.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    reset.mutate();
  }

  if (reset.isSuccess) {
    return (
      <>
        <FormHeading title={t('Password changed')}>{t('You have been signed out everywhere. Sign in with the new password.')}</FormHeading>
        <Link to="/login" className={buttonClass()}>{t('Sign in')}</Link>
      </>
    );
  }

  if (!token) {
    return (
      <>
        <FormHeading title={t('This link is incomplete')}>{t('Open the link from the email again, or request a new one.')}</FormHeading>
        <Link to="/forgot-password" className={buttonClass()}>{t('Request a new link')}</Link>
      </>
    );
  }

  return (
    <>
      <FormHeading title={t('Choose a new password')} />
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {banner && (
          <Alert action={<Link to="/forgot-password" className="font-medium underline">{t('Request a new link')}</Link>}>{banner}</Alert>
        )}
        <PasswordField
          label={t('New password')} autoComplete="new-password"
          value={password} onChange={(e) => setPassword(e.target.value)}
          error={fieldError(reset.error, 'newPassword')}
        />
        <PasswordRules password={password} />
        <Button type="submit" loading={reset.isPending} disabled={!meetsPasswordRules(password)}>{t('Change password')}</Button>
      </form>
    </>
  );
}
