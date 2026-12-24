import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import { getMemberCandidates, inviteMember } from '../../api/members';
import type { InviteTarget } from '../../api/members';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Alert from '../ui/Alert';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { isArabic, t } from '../../lib/i18n';

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }
  return <Button variant="secondary" size="sm" icon={copied ? 'check' : 'link'} onClick={copy}>{copied ? t('Copied') : t('Copy link')}</Button>;
}

export default function InviteForm({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());

  const candidates = useQuery({
    queryKey: ['member-candidates', workspaceId, search],
    queryFn: () => getMemberCandidates(workspaceId, search),
  });

  const invite = useMutation({
    mutationFn: (target: InviteTarget) => inviteMember(workspaceId, target),
    onSuccess: (_invitation, target) => {
      if ('email' in target) setEmail('');
      queryClient.invalidateQueries({ queryKey: ['invitations', workspaceId] });
    },
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    invite.mutate({ email: email.trim() });
  }

  const banner = invite.error ? bannerMessage(invite.error) : undefined;
  const pendingId = invite.isPending && 'userId' in invite.variables ? invite.variables.userId : null;
  const showPeople = search !== '' || !!candidates.data?.length;

  return (
    <div className="flex flex-col gap-5">
      {banner && <Alert>{banner}</Alert>}
      {invite.data && (
        <Alert tone="success" action={invite.data.link && <CopyLink key={invite.data.id} link={invite.data.link} />}>
          {t('{0} is invited. You can also send them the link yourself.', invite.data.email)}
        </Alert>
      )}

      <form noValidate onSubmit={handleSubmit} className="flex items-start gap-2">
        <div className="flex-1">
          <Input
            label={t('Email')} type="email" autoComplete="off" hint={t('They do not need an account yet.')}
            value={email} onChange={(e) => setEmail(e.target.value)}
            error={fieldError(invite.error, 'email')}
          />
        </div>
        <Button type="submit" className="mt-6.5" loading={invite.isPending && !pendingId} disabled={!email.trim()}>{t('Invite')}</Button>
      </form>

      {showPeople && (
        <div className="flex flex-col gap-2 border-t border-line pt-5">
          <Input
            label={t('Or pick someone from your other workspaces')} type="search" placeholder={t('Search by name')} maxLength={100}
            value={searchText} onChange={(e) => setSearchText(e.target.value)}
          />
          {candidates.data?.length === 0 && <p className="py-4 text-center text-fg-muted">{t('No one matches that name.')}</p>}
          <ul className="max-h-64 overflow-y-auto">
            {candidates.data?.map((c) => (
              <li key={c.userId} className="flex items-center gap-3 py-2">
                <Avatar name={c.displayName} />
                <div className="min-w-0 flex-1">
                  <p dir="auto" className="truncate font-medium">{c.displayName}</p>
                  <p className="truncate text-sm text-fg-muted">
                    {t('Also in {0}', c.sharedWorkspaces.join(isArabic ? '، ' : ', '))}
                    {c.sharedWorkspaceCount > c.sharedWorkspaces.length && ` +${c.sharedWorkspaceCount - c.sharedWorkspaces.length}`}
                  </p>
                </div>
                <Button
                  variant="secondary" size="sm" loading={pendingId === c.userId} disabled={invite.isPending}
                  aria-label={t('Invite {0}', c.displayName)}
                  onClick={() => invite.mutate({ userId: c.userId })}
                >
                  {t('Invite')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
