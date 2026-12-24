import { priorityLabels } from '../../api/tasks';
import type { Task, TaskPriority, TaskStatus } from '../../api/tasks';
import { formatShortDate, isPast } from '../../lib/dates';
import { t } from '../../lib/i18n';
import Badge from '../ui/Badge';
import type { Tone } from '../ui/Badge';
import Icon from '../ui/Icon';

const priorityTone: Record<TaskPriority, Tone> = { High: 'brand', Medium: 'neutral', Low: 'neutral' };

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={priorityTone[priority]}>{priorityLabels[priority]}</Badge>;
}

export function DueDate({ date, status }: { date: string | null; status: TaskStatus }) {
  if (!date) return null;
  const overdue = status !== 'Done' && isPast(date);
  return (
    <span
      title={overdue ? t('Overdue') : t('Due date')}
      className={`flex items-center gap-1 text-sm whitespace-nowrap ${overdue ? 'font-medium text-brand-text' : 'text-fg-muted'}`}
    >
      <Icon name="calendar" size={14} />
      <span className="sr-only">{overdue ? t('Overdue') : t('Due date')}</span>
      {formatShortDate(date)}
    </span>
  );
}

export function CommentCount({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="flex items-center gap-1 text-sm text-fg-muted" title={t('{0} comments', count)}>
      <Icon name="comment" size={14} /> {count}
      <span className="sr-only">{t('{0} comments', count)}</span>
    </span>
  );
}

export function ChecklistCount({ task }: { task: Pick<Task, 'checklistDone' | 'checklistTotal'> }) {
  if (!task.checklistTotal) return null;
  return (
    <span className="flex items-center gap-1 text-sm text-fg-muted" title={t('Checklist')}>
      <Icon name="tasks" size={14} /> <span dir="ltr">{task.checklistDone}/{task.checklistTotal}</span>
    </span>
  );
}
