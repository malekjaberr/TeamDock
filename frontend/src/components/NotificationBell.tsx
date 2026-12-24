import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, getUnreadCount, markAllRead } from '../api/activity';
import NotificationList from './NotificationList';
import Button from './ui/Button';
import Icon from './ui/Icon';
import Popover from './ui/Popover';
import { SkeletonRows } from './ui/Skeleton';
import { t } from '../lib/i18n';

const POLL_MS = 60_000;

function Latest({ close }: { close: () => void }) {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: ['notifications', 'latest'],
    queryFn: () => getNotifications(false, 1, 8),
  });
  const readAll = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-line py-2 ps-4 pe-2">
        <h2 className="font-semibold">{t('Notifications')}</h2>
        <Button
          variant="ghost" size="sm" loading={readAll.isPending}
          disabled={!data?.items.some((n) => !n.isRead)}
          onClick={() => readAll.mutate()}
        >
          {t('Mark all as read')}
        </Button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {isPending && <div className="p-3"><SkeletonRows /></div>}
        {isError && <p className="px-4 py-8 text-center text-fg-muted">{t('Notifications could not be loaded.')}</p>}
        {data?.items.length === 0 && (
          <p className="px-4 py-8 text-center text-fg-muted">{t('Assignments, comments and invitations appear here.')}</p>
        )}
        {data && <NotificationList items={data.items} onOpen={close} />}
      </div>
      <Link
        to="/app/notifications"
        onClick={close}
        className="block rounded-b-panel border-t border-line py-2.5 text-center text-sm font-medium text-fg-muted hover:bg-raised hover:text-fg"
      >
        {t('See all notifications')}
      </Link>
    </>
  );
}

export default function NotificationBell({ align = 'end' }: { align?: 'start' | 'end' }) {
  // Pauses by itself while the tab is in the background.
  const { data } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: getUnreadCount,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
  });
  const count = data?.count ?? 0;

  return (
    <Popover
      align={align}
      className="w-88"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          aria-label={count ? t('Notifications, {0} unread', count) : t('Notifications')}
          className="relative flex size-10 items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-raised hover:text-fg"
        >
          <Icon name="bell" />
          {count > 0 && (
            <span aria-hidden="true" className="absolute top-1 end-1 min-w-4.5 rounded-full bg-brand px-1 text-center text-[0.6875rem] leading-4.5 font-semibold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </button>
      )}
    >
      {(close) => <Latest close={close} />}
    </Popover>
  );
}
