import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAllRead } from '../api/activity';
import NotificationList from '../components/NotificationList';
import Button from '../components/ui/Button';
import { buttonClass } from '../components/ui/buttonStyles';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Segmented from '../components/ui/Segmented';
import { SkeletonRows } from '../components/ui/Skeleton';
import { t } from '../lib/i18n';

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [page, setPage] = useState(1);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'list', filter, page],
    queryFn: () => getNotifications(filter === 'unread', page, 20),
    placeholderData: keepPreviousData,
  });
  const readAll = useMutation({
    mutationFn: markAllRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader
        title={t('Notifications')}
        actions={(
          <>
            <Link to="/app/settings#notifications" className={buttonClass('ghost')}>{t('Choose what you receive')}</Link>
            <Button variant="secondary" loading={readAll.isPending} onClick={() => readAll.mutate()}>{t('Mark all as read')}</Button>
          </>
        )}
      />
      <div>
        <Segmented
          label={t('Show')}
          options={[['all', t('All')], ['unread', t('Unread')]]}
          value={filter}
          onChange={(v) => { setFilter(v); setPage(1); }}
        />
      </div>

      {isPending && <SkeletonRows rows={5} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data?.items.length === 0 && (
        <EmptyState
          icon="bell"
          title={filter === 'unread' ? t('Nothing unread') : t('No notifications yet')}
          text={t('Assignments, mentions, comments and invitations appear here.')}
        />
      )}
      {data && data.items.length > 0 && (
        <>
          <div className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-panel">
            <NotificationList items={data.items} />
          </div>
          <Pagination data={data} onChange={setPage} />
        </>
      )}
    </div>
  );
}
