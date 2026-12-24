import { useQuery } from '@tanstack/react-query';
import { getProjectRoadmap } from '../../api/projects';
import { statusLabels } from '../../api/tasks';
import { t } from '../../lib/i18n';
import { DueDate } from '../tasks/taskDisplay';
import Avatar from '../ui/Avatar';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import { SkeletonRows } from '../ui/Skeleton';
import RouteTrack from './RouteTrack';
import { toStops } from './stops';

/** Every task of the project that has a roadmap, one route under the other. */
export default function RoadmapPanel({ projectId, nameOf, onOpen }: {
  projectId: string;
  nameOf: (id: string | null) => string | null;
  onOpen: (taskId: string) => void;
}) {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['tasks', projectId, 'roadmap'],
    queryFn: () => getProjectRoadmap(projectId),
  });

  if (isPending) return <SkeletonRows rows={3} className="h-32" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (data.length === 0) {
    return (
      <EmptyState
        icon="plan" title={t('No roadmaps yet')}
        text={t('Open a task and add its steps in order. Each step unlocks the next, and the whole route appears here.')}
      />
    );
  }

  return (
    <ul className="divide-y divide-line rounded-panel border border-line bg-panel">
      {data.map((task) => {
        const assignee = nameOf(task.assigneeUserId);
        return (
          <li key={task.id} className="flex flex-col gap-3 px-5 py-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button type="button" onClick={() => onOpen(task.id)} className="min-w-0 flex-1 text-start hover:underline">
                <span dir="auto" className="block font-semibold break-words">{task.title}</span>
              </button>
              <span className="text-sm text-fg-muted">{statusLabels[task.status]}</span>
              <DueDate date={task.dueDate} status={task.status} />
              <span className="text-sm text-fg-muted">{t('{0} of {1} done', task.plan.done, task.plan.total)}</span>
              {assignee && <span title={assignee}><Avatar name={assignee} size={26} /></span>}
            </div>
            <RouteTrack label={task.title} stops={toStops(task.plan)} />
          </li>
        );
      })}
    </ul>
  );
}
