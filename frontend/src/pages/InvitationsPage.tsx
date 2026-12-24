import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage } from '../api/fieldErrors';
import { getMyInvitations, respondToInvitation } from '../api/members';
import { getProfile } from '../api/users';
import { useAuth } from '../auth/useAuth';
import VerifyEmailNotice from '../components/VerifyEmailNotice';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import PageHeader from '../components/ui/PageHeader';
import { SkeletonRows } from '../components/ui/Skeleton';
import { formatDate } from '../lib/dates';
import { useHashToken } from '../lib/useHashToken';
import { rich, t } from '../lib/i18n';

export default function InvitationsPage() {
  const token = useHashToken();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['my-invitations', token],
    queryFn: () => getMyInvitations(token),
  });
  const profile = useQuery({ queryKey: ['profile'], queryFn: getProfile });

  const respond = useMutation({
    mutationFn: (v: { id: string; accept: boolean }) => respondToInvitation(v.id, v.accept, token),
    onSuccess: ({ workspaceId }) => {
      queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (workspaceId) {
        queryClient.invalidateQueries({ queryKey: ['workspaces'] });
        navigate(`/app/workspaces/${workspaceId}`);
      }
    },
  });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={t('Invitations')} lead={t('You join a workspace only after you accept.')} />
      {respond.error && <Alert>{bannerMessage(respond.error)}</Alert>}
      {profile.data && !profile.data.emailConfirmed && <VerifyEmailNotice profile={profile.data} />}

      {isPending && <SkeletonRows rows={2} className="h-20" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}

      {data?.length === 0 && (
        <EmptyState
          icon="mail"
          title={t('No open invitations')}
          text={token
            ? t('This link has no open invitation for {0}. It may be for another address, or it was already answered.', user?.email ?? '')
            : t('When someone invites you to a workspace, you can accept or decline it here.')}
        />
      )}

      {data && data.length > 0 && (
        <ul className="divide-y divide-line rounded-panel border border-line bg-panel">
          {data.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p dir="auto" className="truncate font-semibold">{i.workspaceName}</p>
                <p className="text-sm text-fg-muted">{rich('Invited by {0}. Expires {1}.', <bdi>{i.invitedBy}</bdi>, formatDate(i.expiresAt))}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" disabled={respond.isPending} onClick={() => respond.mutate({ id: i.id, accept: false })}>{t('Decline')}</Button>
                <Button
                  loading={respond.isPending && respond.variables.id === i.id && respond.variables.accept}
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: i.id, accept: true })}
                >
                  {t('Accept')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
