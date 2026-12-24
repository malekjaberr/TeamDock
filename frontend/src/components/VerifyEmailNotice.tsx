import { useMutation } from '@tanstack/react-query';
import { bannerMessage } from '../api/fieldErrors';
import { sendEmailConfirmation } from '../api/users';
import type { Profile } from '../api/users';
import Alert from './ui/Alert';
import Button from './ui/Button';
import { t } from '../lib/i18n';

export default function VerifyEmailNotice({ profile }: { profile: Profile }) {
  const send = useMutation({ mutationFn: sendEmailConfirmation });

  if (!profile.emailEnabled) return null; // nothing the user could do about it
  if (send.isSuccess) return <Alert tone="success">{t('Check {0} for the link. It may take a minute.', profile.email)}</Alert>;

  return (
    <>
      <Alert
        tone="warning"
        action={<Button variant="secondary" size="sm" loading={send.isPending} onClick={() => send.mutate()}>{t('Send link')}</Button>}
      >
        {t('Verify {0} to receive email and see invitations sent to it.', profile.email)}
      </Alert>
      {send.error && <Alert>{bannerMessage(send.error)}</Alert>}
    </>
  );
}
