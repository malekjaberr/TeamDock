import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../api/fieldErrors';
import { changePassword } from '../api/users';
import { useAuth } from '../auth/useAuth';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import PasswordField from '../components/ui/PasswordField';
import { meetsPasswordRules, passwordRules } from '../lib/passwordRules';

export default function SettingsPage() {
  const { user, replaceToken } = useAuth();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');

  const change = useMutation({
    mutationFn: () => changePassword(current, next),
    onSuccess: (response) => {
      // Every older token is rejected now; keep this session alive with the new one.
      replaceToken(response.accessToken, response.expiresAtUtc);
      setCurrent('');
      setNext('');
      setConfirm('');
    },
  });

  const mismatch = confirm !== '' && confirm !== next ? 'Passwords do not match.' : undefined;
  const sameAsCurrent =
    next !== '' && next === current ? 'The new password must be different from the current one.' : undefined;
  const canSubmit = current !== '' && meetsPasswordRules(next) && confirm === next && !sameAsCurrent;

  const currentError = fieldError(change.error, 'currentPassword');
  const nextError = sameAsCurrent ?? fieldError(change.error, 'newPassword');
  const banner =
    change.error && !currentError && !fieldError(change.error, 'newPassword')
      ? bannerMessage(change.error)
      : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    change.mutate();
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="text-fg-muted">Manage your account and security.</p>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-bold">Account</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-fg-muted">Display name</dt>
            <dd className="truncate font-semibold">{user?.displayName}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-fg-muted">Email</dt>
            <dd className="truncate font-semibold">{user?.email}</dd>
          </div>
        </dl>
      </Card>

      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">Change password</h2>
          <p className="text-fg-muted">
            After changing it, you are signed out of every other device.
          </p>
        </div>

        {change.isSuccess && !change.isPending && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400"
          >
            Password changed. Other sessions have been signed out.
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          {banner && <Alert>{banner}</Alert>}

          <PasswordField
            label="Current password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => { change.reset(); setCurrent(e.target.value); }}
            error={currentError}
          />

          <PasswordField
            label="New password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => { change.reset(); setNext(e.target.value); }}
            error={nextError}
          />

          <ul className="-mt-3 flex flex-col gap-1 text-sm" aria-label="Password requirements">
            {passwordRules.map((r) => {
              const ok = r.test(next);
              return (
                <li key={r.label} className={ok ? 'text-emerald-400' : 'text-fg-muted'}>
                  <span aria-hidden="true">{ok ? '✓' : '○'}</span> {r.label}
                </li>
              );
            })}
          </ul>

          <PasswordField
            label="Confirm new password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => { change.reset(); setConfirm(e.target.value); }}
            error={mismatch}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={change.isPending} disabled={!canSubmit}>
              Change password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}