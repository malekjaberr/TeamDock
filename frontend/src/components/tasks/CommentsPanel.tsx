import { useState } from 'react';
import type { FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import { createComment, deleteComment, getComments, updateComment } from '../../api/comments';
import { useAuth } from '../../auth/useAuth';
import { formatDateTime } from '../../lib/dates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import Pagination from '../ui/Pagination';
import Skeleton from '../ui/Skeleton';
import Textarea from '../ui/Textarea';

const PAGE_SIZE = 20;

type Props = { taskId: string; frozen: boolean; isOwner: boolean };

export default function CommentsPanel({ taskId, frozen, isOwner }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const comments = useQuery({
    queryKey: ['comments', taskId, page],
    queryFn: () => getComments(taskId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['comments', taskId] });

  const add = useMutation({
    mutationFn: () => createComment(taskId, text.trim()),
    onSuccess: () => {
      // Jump to the last page, where the new comment lives (oldest first).
      const total = (comments.data?.totalCount ?? 0) + 1;
      setText('');
      setPage(Math.max(1, Math.ceil(total / PAGE_SIZE)));
      refresh();
    },
  });

  const edit = useMutation({
    mutationFn: (v: { id: string; content: string }) => updateComment(v.id, v.content),
    onSuccess: () => {
      setEditingId(null);
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteComment(id),
    onSuccess: () => {
      setConfirmId(null);
      if (comments.data?.items.length === 1 && page > 1) setPage(page - 1);
      refresh();
    },
  });

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    add.mutate();
  }

  const addBanner = add.error && !fieldError(add.error, 'content') ? bannerMessage(add.error) : undefined;
  const total = comments.data?.totalCount ?? 0;

  return (
    <section className="flex flex-col gap-4 border-t border-ink-700 pt-5" aria-label="Comments">
      <h3 className="font-display text-lg font-bold">Comments ({total})</h3>

      {comments.isPending && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      )}

      {comments.isError && (
        <ErrorState
          title="Could not load comments"
          message={comments.error instanceof Error ? comments.error.message : 'Try again.'}
          onRetry={() => comments.refetch()}
        />
      )}

      {comments.data && comments.data.items.length === 0 && (
        <p className="rounded-xl border border-dashed border-ink-700 px-4 py-6 text-center text-sm text-fg-muted">
          {frozen ? 'No comments.' : 'No comments yet. Start the discussion.'}
        </p>
      )}

      {comments.data && comments.data.items.length > 0 && (
        <>
          <ul className={`flex flex-col gap-3 transition-opacity ${comments.isPlaceholderData ? 'opacity-60' : ''}`}>
            {comments.data.items.map((c) => {
              const mine = c.authorUserId === user?.userId;
              const canDelete = !frozen && (mine || isOwner);
              const isEditing = editingId === c.id;

              return (
                <li key={c.id} className="flex gap-3 rounded-xl bg-ink-800 p-4">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-700 text-sm font-semibold"
                  >
                    {c.authorDisplayName.charAt(0).toUpperCase()}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold">
                        {c.authorDisplayName}
                        {mine && <span className="font-normal text-fg-muted"> (you)</span>}
                      </span>
                      <span className="text-xs text-fg-muted">
                        {formatDateTime(c.createdAt)}
                        {c.updatedAt && ' · edited'}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-col gap-3">
                        <Textarea
                          label="Edit comment"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          error={fieldError(edit.error, 'content')}
                          maxLength={2000}
                        />
                        {edit.error && !fieldError(edit.error, 'content') && (
                          <Alert>{bannerMessage(edit.error)}</Alert>
                        )}
                        <div className="flex gap-2">
                          <Button
                            className="min-h-9 px-4 text-sm"
                            loading={edit.isPending}
                            disabled={!editText.trim()}
                            onClick={() => edit.mutate({ id: c.id, content: editText.trim() })}
                          >
                            Save
                          </Button>
                          <Button variant="ghost" className="min-h-9 px-4 text-sm" onClick={() => setEditingId(null)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="break-words whitespace-pre-wrap">{c.content}</p>
                    )}

                    {!isEditing && !frozen && (mine || canDelete) && (
                      <div className="flex flex-wrap items-center gap-1">
                        {mine && (
                          <Button
                            variant="ghost"
                            className="min-h-9 px-3 text-sm"
                            onClick={() => {
                              edit.reset();
                              setConfirmId(null);
                              setEditingId(c.id);
                              setEditText(c.content);
                            }}
                          >
                            Edit
                          </Button>
                        )}
                        {canDelete && confirmId !== c.id && (
                          <Button
                            variant="ghost"
                            className="min-h-9 px-3 text-sm hover:text-brand-400"
                            onClick={() => { remove.reset(); setConfirmId(c.id); }}
                          >
                            {mine ? 'Delete' : 'Delete (moderate)'}
                          </Button>
                        )}
                        {confirmId === c.id && (
                          <span className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="text-fg-muted">Delete this comment?</span>
                            <Button
                              className="min-h-9 px-3 text-sm"
                              loading={remove.isPending}
                              onClick={() => remove.mutate(c.id)}
                            >
                              Confirm
                            </Button>
                            <Button variant="ghost" className="min-h-9 px-3 text-sm" onClick={() => setConfirmId(null)}>
                              Cancel
                            </Button>
                          </span>
                        )}
                      </div>
                    )}

                    {confirmId === c.id && remove.error && <Alert>{bannerMessage(remove.error)}</Alert>}
                  </div>
                </li>
              );
            })}
          </ul>

          <Pagination
            page={comments.data.page}
            totalPages={Math.max(1, Math.ceil(comments.data.totalCount / comments.data.pageSize))}
            totalCount={comments.data.totalCount}
            onChange={setPage}
          />
        </>
      )}

      {frozen ? (
        <p className="rounded-xl border border-accent-500/40 bg-accent-500/10 px-4 py-3 text-sm text-accent-500">
          This project is read-only, so comments cannot be added or changed.
        </p>
      ) : (
        <form noValidate onSubmit={handleAdd} className="flex flex-col gap-3">
          {addBanner && <Alert>{addBanner}</Alert>}
          <Textarea
            label="Add a comment"
            value={text}
            onChange={(e) => setText(e.target.value)}
            error={fieldError(add.error, 'content')}
            maxLength={2000}
            placeholder="Write something helpful..."
          />
          <div className="flex justify-end">
            <Button type="submit" loading={add.isPending} disabled={!text.trim()}>
              Post comment
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}