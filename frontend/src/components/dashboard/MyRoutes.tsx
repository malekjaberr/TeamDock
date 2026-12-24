import { Link } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import type { MyTask } from '../../api/myTasks';
import { getPlan } from '../../api/taskParts';
import { rich, t } from '../../lib/i18n';
import RouteTrack from '../roadmap/RouteTrack';
import { toStops } from '../roadmap/stops';
import Panel from '../ui/Panel';
import Skeleton from '../ui/Skeleton';

/** Roadmaps of the caller's own open tasks. */
export default function MyRoutes({ tasks }: { tasks: MyTask[] }) {
  const plans = useQueries({
    queries: tasks.map((task) => ({ queryKey: ['plan', task.id], queryFn: () => getPlan(task.id) })),
  });

  return (
    <Panel flush title={t('Your roadmaps')} description={t('The boat shows how far each task has come.')}>
      <ul className="divide-y divide-line border-t border-line">
        {tasks.map((task, i) => (
          <li key={task.id} className="flex flex-col gap-3 px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <Link to={`/app/projects/${task.projectId}?task=${task.id}`} className="min-w-0 hover:underline">
                <span dir="auto" className="block font-semibold">{task.title}</span>
              </Link>
              <span className="text-sm text-fg-muted">
                {rich('{0} in {1}', <bdi>{task.projectName}</bdi>, <bdi>{task.workspaceName}</bdi>)}
              </span>
            </div>
            {plans[i].data ? <RouteTrack label={task.title} stops={toStops(plans[i].data)} /> : <Skeleton className="h-16" />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
