import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPreferences, updatePreferences } from '../api/activity';
import type { NotificationPreference, NotificationType } from '../api/activity';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { changePassword, getProfile, updateProfile } from '../api/users';
import type { Profile } from '../api/users';
import { getSession, setSession } from '../auth/session';
import VerifyEmailNotice from '../components/VerifyEmailNotice';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import Input from '../components/ui/Input';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import PasswordField from '../components/ui/PasswordField';
import PasswordRules from '../components/ui/PasswordRules';
import Segmented from '../components/ui/Segmented';
import { SkeletonRows } from '../components/ui/Skeleton';
import { meetsPasswordRules } from '../lib/passwordRules';
import { setTheme, useTheme } from '../lib/theme';
import { lang, setLang, t } from '../lib/i18n';

function AccountPanel({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(profile.displayName);

  const save = useMutation({
    mutationFn: () => updateProfile(name.trim()),
    onSuccess: (updated) => {
      const session = getSession();
      if (session) setSession({ ...session, user: { ...session.user, displayName: updated.displayName } });
      queryClient.setQueryData(['profile'], updated);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <Panel title={t('Account')}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {save.error && !fieldError(save.error, 'displayName') && <Alert>{bannerMessage(save.error)}</Alert>}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <Input
              label={t('Name')} autoComplete="name" maxLength={100}
              value={name} onChange={(e) => setName(e.target.value)}
              error={fieldError(save.error, 'displayName')}
            />
          </div>
          <Button type="submit" loading={save.isPending} disabled={!name.trim() || name.trim() === profile.displayName}>
            {t('Save name')}
          </Button>
        </div>
        <div>
          <p className="text-sm font-medium">{t('Email')}</p>
          <p className="flex flex-wrap items-center gap-2">
            {profile.email}
            {profile.emailConfirmed && <Badge tone="ok">{t('Verified')}</Badge>}
          </p>
        </div>
        {!profile.emailConfirmed && <VerifyEmailNotice profile={profile} />}
      </form>
    </Panel>
  );
}

const typeLabels: Record<NotificationType, string> = {
  TaskAssigned: t('A task is assigned to you'),
  Mentioned: t('Someone mentions you'),
  CommentAdded: t('New comments on your tasks and discussions'),
  TaskStatusChanged: t('The status of your tasks changes'),
  WorkspaceMembership: t('Invitations, answers and ownership'),
};

function NotificationsPanel({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const key = ['notification-preferences'];
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: key, queryFn: getPreferences });

  // Saved on every click, with the screen updated first and restored if the server refuses.
  const save = useMutation({
    mutationFn: updatePreferences,
    onMutate: (next) => {
      const previous = queryClient.getQueryData<NotificationPreference[]>(key);
      queryClient.setQueryData(key, next);
      return { previous };
    },
    onError: (_error, _next, context) => queryClient.setQueryData(key, context?.previous),
  });

  const emailReady = profile.emailEnabled && profile.emailConfirmed;
  const toggle = (type: NotificationType, change: Partial<NotificationPreference>) =>
    save.mutate(data!.map((p) => (p.type === type ? { ...p, ...change } : p)));

  return (
    <div id="notifications">
      <Panel
        title={t('Notifications')}
        description={!profile.emailEnabled
          ? t('This server does not send email, so notifications appear in the app only.')
          : !profile.emailConfirmed ? t('Verify your email to receive notifications there.') : t('Changes are saved right away.')}
      >
        {isPending && <SkeletonRows rows={5} className="h-9" />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {save.error && <Alert>{bannerMessage(save.error)}</Alert>}
        {data && (
          <table className="w-full">
            <thead>
              <tr className="text-sm text-fg-muted">
                <th scope="col" className="pb-2 text-start font-normal">{t('Tell me when')}</th>
                <th scope="col" className="w-16 pb-2 text-center font-normal">{t('In app')}</th>
                <th scope="col" className="w-16 pb-2 text-center font-normal">{t('Email')}</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(typeLabels) as NotificationType[]).map((type) => {
                const p = data.find((x) => x.type === type)!;
                return (
                  <tr key={type} className="border-t border-line">
                    <th scope="row" className="py-2.5 pe-3 text-start font-normal">{typeLabels[type]}</th>
                    <td className="text-center">
                      <input
                        type="checkbox" className="size-4.5" checked={p.inApp}
                        aria-label={t('{0}: in the app', typeLabels[type])}
                        onChange={(e) => toggle(type, { inApp: e.target.checked })}
                      />
                    </td>
                    <td className="text-center">
                      <input
                        type="checkbox" className="size-4.5 disabled:opacity-40" checked={p.email} disabled={!emailReady}
                        aria-label={t('{0}: by email', typeLabels[type])}
                        onChange={(e) => toggle(type, { email: e.target.checked })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}

function PasswordPanel() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');

  const change = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: (r) => {
      // Every older token is rejected now; keep this session alive with the new pair.
      const session = getSession();
      if (session) {
        setSession({
          ...session,
          token: r.accessToken,
          refreshToken: r.refreshToken,
          expiresAt: new Date(r.expiresAtUtc).getTime(),
        });
      }
      setCurrent('');
      setNext('');
    },
  });

  const same = next !== '' && next === current ? t('Choose a password different from the current one.') : undefined;
  const currentError = fieldError(change.error, 'currentPassword');
  const nextError = same ?? fieldError(change.error, 'newPassword');
  const banner = change.error ? bannerMessage(change.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    change.mutate();
  }

  return (
    <Panel title={t('Password')} description={t('Changing it signs you out on every other device.')}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {change.isSuccess && <Alert tone="success">{t('Password changed. Other devices have been signed out.')}</Alert>}
        {banner && <Alert>{banner}</Alert>}
        <PasswordField
          label={t('Current password')} autoComplete="current-password"
          value={current} onChange={(e) => setCurrent(e.target.value)} error={currentError}
        />
        <PasswordField
          label={t('New password')} autoComplete="new-password"
          value={next} onChange={(e) => setNext(e.target.value)} error={nextError}
        />
        <PasswordRules password={next} />
        <div>
          <Button type="submit" loading={change.isPending} disabled={!current || !meetsPasswordRules(next) || !!same}>
            {t('Change password')}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

export default function SettingsPage() {
  const theme = useTheme();
  const profile = useQuery({ queryKey: ['profile'], queryFn: getProfile });

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={t('Settings')} />
      {profile.isPending && <SkeletonRows rows={2} className="h-48" />}
      {profile.isError && <ErrorState error={profile.error} onRetry={() => profile.refetch()} />}
      {profile.data && (
        <>
          <AccountPanel profile={profile.data} />
          <Panel
            title={t('Appearance')}
            description={t('Applies to this browser.')}
            actions={(
              <div className="flex flex-wrap gap-3">
                <Segmented label={t('Language')} options={[['en', 'English'], ['ar', 'العربية']]} value={lang} onChange={setLang} />
                <Segmented label={t('Theme')} options={[['dark', t('Dark')], ['light', t('Light')]]} value={theme} onChange={setTheme} />
              </div>
            )}
          />
          <NotificationsPanel profile={profile.data} />
          <PasswordPanel />
        </>
      )}
    </div>
  );
}
