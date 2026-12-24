import type { TaskComment } from '../../api/comments';

export default function CommentText({ comment }: { comment: Pick<TaskComment, 'content' | 'mentions'> }) {
  // Longest first, so "@Samuel" is not split at "@Sam".
  const tags = comment.mentions.map((m) => `@${m.displayName}`).sort((a, b) => b.length - a.length);
  const escaped = tags.map((tag) => tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const parts = tags.length ? comment.content.split(new RegExp(`(${escaped.join('|')})`)) : [comment.content];

  return (
    <p dir="auto" className="break-words whitespace-pre-wrap">
      {parts.map((part, i) => (tags.includes(part)
        ? <span key={i} className="rounded bg-info-text/15 px-1 font-medium text-info-text">{part}</span>
        : part))}
    </p>
  );
}
