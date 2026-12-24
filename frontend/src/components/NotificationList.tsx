import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { markRead } from '../api/activity';
import type { AppNotification, NotificationType } from '../api/activity';
import { getWorkspaces } from '../api/workspaces';
import { formatAgo } from '../lib/dates';
import { translateServer } from '../lib/serverMessages';
import Icon from './ui/Icon';
import type { IconName } from './ui/Icon';
import { t } from '../lib/i18n';

const icons: Record<NotificationType, IconName> = {
  TaskAssigned: 'user',
  CommentAdded: 'comment',
  TaskStatusChanged: 'board',
  Mentioned: 'comment',
  WorkspaceMembership: 'mail',
};

export default function NotificationList({ items, onOpen }: { items: AppNotification[]; onOpen?: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });

  const read = useMutation({
    mutationFn: markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  function open(n: AppNotification) {
    if (!n.isRead) read.mutate(n.id);
    onOpen?.();
    if (n.projectId) navigate(`/app/projects/${n.projectId}${n.taskId ? `?task=${n.taskId}` : ''}`);
    else if (workspaces.data?.some((w) => w.id === n.workspaceId)) navigate(`/app/workspaces/${n.workspaceId}`);
    else navigate('/app/invitations');
  }

  return (
    <ul className="flex flex-col">
      {items.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            onClick={() => open(n)}
            className="flex w-full items-start gap-3 px-4 py-3 text-start outline-offset-[-2px] transition-colors hover:bg-raised"
          >
            <Icon name={icons[n.type]} className="mt-0.5 text-fg-muted" />
            <span className="min-w-0 flex-1">
              <span className={`block break-words ${n.isRead ? 'text-fg-muted' : ''}`}>{translateServer(n.message)}</span>
              <span className="text-xs text-fg-muted">{formatAgo(n.createdAt)}</span>
            </span>
            {!n.isRead && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand"><span className="sr-only">{t('Unread')}</span></span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
