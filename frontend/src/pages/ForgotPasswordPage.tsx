import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { forgotPassword } from '../api/auth';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import FormHeading from '../components/FormHeading';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import { t } from '../lib/i18n';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const send = useMutation({ mutationFn: () => forgotPassword(email.trim()) });
  const banner = send.error ? bannerMessage(send.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    send.mutate();
  }

  const back = <Link to="/login" className="text-fg-muted hover:text-fg hover:underline">{t('Back to sign in')}</Link>;

  if (send.isSuccess) {
    return (
      <>
        <FormHeading title={t('Check your email')}>
          {t('If {0} has an account, a link to choose a new password is on its way. It works once and expires in 30 minutes.', email.trim())}
        </FormHeading>
        {back}
      </>
    );
  }

  return (
    <>
      <FormHeading title={t('Reset your password')}>{t('Enter your email and we will send you a link.')}</FormHeading>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {banner && <Alert>{banner}</Alert>}
        <Input
          label={t('Email')} type="email" autoComplete="email" required
          value={email} onChange={(e) => setEmail(e.target.value)}
          error={fieldError(send.error, 'email')}
        />
        <Button type="submit" loading={send.isPending} disabled={!email.trim()}>{t('Send link')}</Button>
      </form>
      {back}
    </>
  );
}
