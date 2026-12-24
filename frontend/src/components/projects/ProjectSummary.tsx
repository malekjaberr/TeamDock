import { useQuery } from '@tanstack/react-query';
import { getProjectSummary } from '../../api/projects';
import Progress from '../ui/Progress';
import Skeleton from '../ui/Skeleton';
import { t } from '../../lib/i18n';

/** One quiet line of numbers. Only what needs attention gets a colour. */
export default function ProjectSummary({ projectId }: { projectId: string }) {
  const { data, isPending } = useQuery({
    queryKey: ['project-summary', projectId],
    queryFn: () => getProjectSummary(projectId),
  });

  if (isPending) return <Skeleton className="h-10" />;
  if (!data || data.totalTasks === 0) return null; // the tasks tab explains the empty project

  const facts = [
    { label: t('overdue'), value: data.overdue, tone: 'text-brand-text' },
    { label: t('due in 7 days'), value: data.dueSoon, tone: 'text-accent-text' },
    { label: t('without an assignee'), value: data.unassignedOpen, tone: 'text-fg' },
  ].filter((f) => f.value > 0);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div className="flex min-w-56 flex-1 items-center gap-3 sm:max-w-sm">
        <Progress label={t('Project completion')} done={data.done} total={data.totalTasks} className="flex-1" />
        <span className="text-sm text-fg-muted">{t('{0} of {1} tasks done', data.done, data.totalTasks)}</span>
      </div>
      {facts.map((f) => (
        <span key={f.label} className="text-sm text-fg-muted">
          <span className={`font-semibold ${f.tone}`}>{f.value}</span> {f.label}
        </span>
      ))}
    </div>
  );
}
