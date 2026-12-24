import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProjectComments } from '../../api/comments';
import { formatAgo, formatDateTime } from '../../lib/dates';
import { rich, t } from '../../lib/i18n';
import Avatar from '../ui/Avatar';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Pagination from '../ui/Pagination';
import { SkeletonRows } from '../ui/Skeleton';
import CommentText from './CommentText';

/** The newest comments of the whole project. Answering happens in the task. */
export default function DiscussionPanel({ projectId, onOpen }: { projectId: string; onOpen: (taskId: string) => void }) {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['comments', 'project', projectId, page],
    queryFn: () => getProjectComments(projectId, page),
    placeholderData: keepPreviousData,
  });

  if (isPending) return <SkeletonRows rows={4} className="h-20" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (data.items.length === 0) {
    return (
      <EmptyState
        icon="comment" title={t('No comments yet')}
        text={t('Open a task to start the conversation. Type @ to mention a teammate and they are notified.')}
      />
    );
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <ul className="divide-y divide-line rounded-panel border border-line bg-panel">
        {data.items.map((c) => (
          <li key={c.id} className="flex gap-3 px-5 py-4">
            <Avatar name={c.authorDisplayName} size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-fg-muted">
                {rich('{0} on {1}',
                  <bdi className="font-semibold text-fg">{c.authorDisplayName}</bdi>,
                  <button type="button" onClick={() => onOpen(c.taskId)} className="text-start font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg">
                    <bdi>{c.taskTitle}</bdi>
                  </button>)}
                <time dateTime={c.createdAt} title={formatDateTime(c.createdAt)} className="ms-2 text-sm">{formatAgo(c.createdAt)}</time>
              </p>
              <div className="pt-1"><CommentText comment={c} /></div>
            </div>
          </li>
        ))}
      </ul>
      <Pagination data={data} onChange={setPage} />
    </div>
  );
}
