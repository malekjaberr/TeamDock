import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../api/ApiError';
import { getWorkspace } from '../api/workspaces';
import MembersPanel from '../components/workspaces/MembersPanel';
import OverviewPanel from '../components/workspaces/OverviewPanel';
import ProjectsPanel from '../components/projects/ProjectsPanel';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import Skeleton from '../components/ui/Skeleton';

const tabs = [
  { id: 'projects', label: 'Projects' },
  { id: 'members', label: 'Members' },
  { id: 'overview', label: 'Overview' },
] as const;

export default function WorkspaceDetailsPage() {
  const { workspaceId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabs.find((t) => t.id === searchParams.get('tab'))?.id ?? 'projects';

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => getWorkspace(workspaceId),
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <ErrorState
        title={notFound ? 'Workspace not found' : 'Something went wrong'}
        message={
          notFound
            ? "It doesn't exist, or you are not a member of it."
            : error instanceof Error ? error.message : 'Could not load the workspace.'
        }
        onRetry={notFound ? undefined : () => refetch()}
        extra={<Link to="/app"><Button>Back to workspaces</Button></Link>}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link to="/app" className="text-sm text-fg-muted transition hover:text-fg">← All workspaces</Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl font-bold">{data.name}</h1>
        <Badge tone={data.role === 'Owner' ? 'brand' : 'neutral'}>{data.role}</Badge>
        {data.isArchived && <Badge tone="accent">Archived</Badge>}
      </div>

      <div role="tablist" aria-label="Workspace sections" className="flex gap-2 overflow-x-auto border-b border-ink-700">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setSearchParams({ tab: t.id }, { replace: true })}
            className={`min-h-11 shrink-0 border-b-2 px-4 font-semibold transition ${
              tab === t.id ? 'border-brand-500 text-fg' : 'border-transparent text-fg-muted hover:text-fg'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === 'projects' && <ProjectsPanel workspace={data} />}
        {tab === 'members' && <MembersPanel workspace={data} />}
        {tab === 'overview' && <OverviewPanel workspace={data} />}
      </div>
    </div>
  );
}