import { Link } from 'react-router-dom';
import type { Workspace, WorkspaceStats } from '../../api/workspaces';
import { t } from '../../lib/i18n';
import Badge from '../ui/Badge';
import Flag from '../ui/Flag';
import Progress from '../ui/Progress';

export default function WorkspaceGrid({ items, stats }: { items: Workspace[]; stats?: WorkspaceStats[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((w) => {
        const s = stats?.find((x) => x.workspaceId === w.id);
        const total = s ? s.openTasks + s.doneTasks : 0;
        return (
          <li key={w.id}>
            <Link
              to={`/app/workspaces/${w.id}`}
              className="flex h-full flex-col gap-4 rounded-panel border border-line bg-panel p-5 transition-colors hover:border-line-strong"
            >
              <span className="flex items-start gap-3.5">
                <Flag id={w.id} size={44} muted={w.isArchived} />
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="block truncate font-display text-base font-semibold">{w.name}</span>
                  <span dir="auto" className="line-clamp-2 text-sm text-fg-muted">{w.description ?? t('No description.')}</span>
                </span>
                <Badge tone={w.role === 'Owner' ? 'info' : 'neutral'}>{t(w.role)}</Badge>
              </span>
              {s && (
                <span className="mt-auto flex flex-col gap-2">
                  <Progress label={t('Tasks done')} done={s.doneTasks} total={total} />
                  <span className="flex flex-wrap gap-x-4 text-sm text-fg-muted">
                    <span>{t('{0} members', s.members)}</span>
                    <span>{t('{0} projects', s.projects)}</span>
                    <span>{t('{0} open tasks', s.openTasks)}</span>
                  </span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
