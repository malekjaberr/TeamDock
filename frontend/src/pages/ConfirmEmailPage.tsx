import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { confirmEmail } from '../api/auth';
import { bannerMessage } from '../api/fieldErrors';
import FormHeading from '../components/FormHeading';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import { useHashToken } from '../lib/useHashToken';
import { t } from '../lib/i18n';

export default function ConfirmEmailPage() {
  const token = useHashToken();
  const queryClient = useQueryClient();
  const confirm = useMutation({
    mutationFn: () => confirmEmail(token!),
    onSuccess: () => queryClient.invalidateQueries(),
  });

  if (confirm.isSuccess) {
    return (
      <>
        <FormHeading title={t('Email verified')}>{t('You can now receive notifications by email and see your invitations.')}</FormHeading>
        <Link to="/app" className={buttonClass()}>{t('Open TeamDock')}</Link>
      </>
    );
  }

  // A button rather than automatic: mail scanners open links, and this one works only once.
  return (
    <>
      <FormHeading title={t('Verify your email')}>
        {token ? t('Confirm that this address belongs to you.') : t('This link is incomplete. Open it from the email again.')}
      </FormHeading>
      {confirm.error && <Alert>{bannerMessage(confirm.error)} {t('You can ask for a new link in Settings.')}</Alert>}
      {token && <Button loading={confirm.isPending} onClick={() => confirm.mutate()}>{t('Verify email')}</Button>}
      <Link to="/app" className="text-fg-muted hover:text-fg hover:underline">{t('Open TeamDock')}</Link>
    </>
  );
}
