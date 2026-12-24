import { useState } from 'react';
import type { FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createComment, deleteComment, getComments, updateComment } from '../../api/comments';
import type { TaskComment } from '../../api/comments';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import type { Member } from '../../api/members';
import { useAuth } from '../../auth/useAuth';
import { formatAgo, formatDateTime } from '../../lib/dates';
import { findMentions } from '../../lib/mentions';
import { useUnsaved } from '../../lib/useUnsaved';
import Alert from '../ui/Alert';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import Pagination from '../ui/Pagination';
import { SkeletonRows } from '../ui/Skeleton';
import CommentText from './CommentText';
import MentionTextarea from './MentionTextarea';
import { t } from '../../lib/i18n';

const PAGE_SIZE = 20;

function CommentItem({ comment: c, members, frozen, isOwner, refresh }: {
  comment: TaskComment;
  members: Member[];
  frozen: boolean;
  isOwner: boolean;
  refresh: () => void;
}) {
  const { user } = useAuth();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [text, setText] = useState(c.content);
  const mine = c.authorUserId === user?.userId;
  useUnsaved(mode === 'edit' && text !== c.content);

  const edit = useMutation({
    mutationFn: () => updateComment(c.id, text.trim(), findMentions(text, members)),
    onSuccess: () => { setMode('view'); refresh(); },
  });
  const remove = useMutation({ mutationFn: () => deleteComment(c.id), onSuccess: refresh });
  const failure = mode === 'edit' ? edit.error : mode === 'delete' ? remove.error : null;

  return (
    <li className="flex gap-3">
      <Avatar name={c.authorDisplayName} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <bdi className="font-medium">{c.authorDisplayName}</bdi>
          <time dateTime={c.createdAt} title={formatDateTime(c.createdAt)} className="text-sm text-fg-muted">{formatAgo(c.createdAt)}</time>
          {c.updatedAt && <span className="text-sm text-fg-muted">{t('(edited)')}</span>}
        </div>

        {mode === 'edit' ? (
          <MentionTextarea label={t('Edit comment')} hideLabel value={text} onChange={setText} members={members} error={fieldError(edit.error, 'content')} />
        ) : <CommentText comment={c} />}
        {failure && bannerMessage(failure) && <Alert>{bannerMessage(failure)}</Alert>}

        {!frozen && (
          <div className="flex items-center gap-1">
            {mode === 'view' && (
              <span className="-ms-2 flex">
                {mine && <Button variant="ghost" size="sm" className="px-2" onClick={() => { setText(c.content); edit.reset(); setMode('edit'); }}>{t('Edit')}</Button>}
                {(mine || isOwner) && <Button variant="ghost" size="sm" className="px-2" onClick={() => { remove.reset(); setMode('delete'); }}>{t('Delete')}</Button>}
              </span>
            )}
            {mode === 'edit' && (
              <>
                <Button size="sm" loading={edit.isPending} disabled={!text.trim()} onClick={() => edit.mutate()}>{t('Save')}</Button>
                <Button variant="ghost" size="sm" onClick={() => setMode('view')}>{t('Cancel')}</Button>
              </>
            )}
            {mode === 'delete' && (
              <>
                <span className="pe-1 text-sm text-fg-muted">{t('Delete this comment?')}</span>
                <Button size="sm" variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>{t('Delete')}</Button>
                <Button variant="ghost" size="sm" onClick={() => setMode('view')}>{t('Keep')}</Button>
              </>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export default function CommentsSection({ taskId, members, frozen, isOwner }: {
  taskId: string;
  members: Member[];
  frozen: boolean;
  isOwner: boolean;
}) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [text, setText] = useState('');
  useUnsaved(text.trim() !== '');

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['comments', taskId, page],
    queryFn: () => getComments(taskId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['comments'] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['task', taskId] });
  };

  const add = useMutation({
    mutationFn: () => createComment(taskId, text.trim(), findMentions(text, members)),
    onSuccess: () => {
      setText('');
      // Oldest first: the new comment is on the last page.
      setPage(Math.max(1, Math.ceil(((data?.totalCount ?? 0) + 1) / PAGE_SIZE)));
      refresh();
    },
  });
  const banner = add.error ? bannerMessage(add.error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    add.mutate();
  }

  return (
    <section aria-label={t('Comments')} className="flex min-w-0 flex-col gap-4">
      {isPending && <SkeletonRows rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {data?.totalCount === 0 && (
        <p className="py-4 text-center text-fg-muted">{frozen ? t('No comments.') : t('No comments yet. Ask a question or share an update.')}</p>
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className="flex flex-col gap-4">
            {data.items.map((c) => (
              <CommentItem key={c.id} comment={c} members={members} frozen={frozen} isOwner={isOwner} refresh={refresh} />
            ))}
          </ul>
          <Pagination data={data} onChange={setPage} />
        </>
      )}
      {data && data.items.length === 0 && page > 1 && (
        <Button variant="secondary" size="sm" className="self-start" onClick={() => setPage(1)}>{t('Show earlier comments')}</Button>
      )}
      {!frozen && (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-2">
          {banner && <Alert>{banner}</Alert>}
          <MentionTextarea
            label={t('New comment')} hideLabel placeholder={t('Write a comment. Type @ to mention someone.')}
            value={text} onChange={setText} members={members} error={fieldError(add.error, 'content')}
          />
          <Button type="submit" size="sm" className="self-end" loading={add.isPending} disabled={!text.trim()}>{t('Post comment')}</Button>
        </form>
      )}
    </section>
  );
}
