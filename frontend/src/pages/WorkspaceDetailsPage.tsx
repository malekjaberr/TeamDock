import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../api/ApiError';
import { getWorkspace } from '../api/workspaces';
import Crumbs from '../components/Crumbs';
import ProjectsPanel from '../components/projects/ProjectsPanel';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import { buttonClass } from '../components/ui/buttonStyles';
import ErrorState from '../components/ui/ErrorState';
import Flag from '../components/ui/Flag';
import PageHeader from '../components/ui/PageHeader';
import Skeleton, { SkeletonRows } from '../components/ui/Skeleton';
import Tabs from '../components/ui/Tabs';
import AuditPanel from '../components/workspaces/AuditPanel';
import LabelsPanel from '../components/workspaces/LabelsPanel';
import MembersPanel from '../components/workspaces/MembersPanel';
import WorkspaceSettingsPanel from '../components/workspaces/WorkspaceSettingsPanel';
import { t } from '../lib/i18n';

const allTabs = [
  { id: 'projects', label: t('Projects') },
  { id: 'members', label: t('Members') },
  { id: 'labels', label: t('Labels') },
  { id: 'history', label: t('History') },
  { id: 'settings', label: t('Settings') },
] as const;

export default function WorkspaceDetailsPage() {
  const { workspaceId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => getWorkspace(workspaceId),
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-64" />
        <SkeletonRows rows={4} />
      </div>
    );
  }

  if (isError) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <ErrorState
        title={notFound ? t('Workspace not found') : undefined}
        message={notFound ? t('It does not exist, or you are not a member of it.') : undefined}
        error={error}
        onRetry={notFound ? undefined : () => refetch()}
        extra={<Link to="/app" className={buttonClass()}>{t('Go to your workspaces')}</Link>}
      />
    );
  }

  const tabs = allTabs.filter((item) => item.id !== 'history' || data.role === 'Owner');
  const tab = tabs.find((item) => item.id === searchParams.get('tab'))?.id ?? 'projects';

  return (
    // The key resets forms and filters when switching from one workspace to another.
    <div key={data.id} className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Crumbs items={[{ label: t('Home'), to: '/app' }]} />
        <PageHeader
          title={data.name}
          lead={data.description}
          media={<Flag id={data.id} size={44} muted={data.isArchived} />}
          badges={(
            <>
              <Badge tone={data.role === 'Owner' ? 'info' : 'neutral'}>{t(data.role)}</Badge>
              {data.isArchived && <Badge tone="accent">{t('Archived')}</Badge>}
            </>
          )}
        />
      </div>

      {data.isArchived && (
        <Alert tone="warning">
          {data.role === 'Owner'
            ? t('This workspace is archived and read-only. You can restore it in Settings.')
            : t('This workspace is archived and read-only. Its owner can restore it.')}
        </Alert>
      )}

      <Tabs
        label={t('Workspace sections')}
        items={tabs}
        value={tab}
        onChange={(id) => setSearchParams({ tab: id }, { replace: true })}
      />
      <div role="tabpanel" aria-label={tabs.find((item) => item.id === tab)!.label}>
        {tab === 'projects' && <ProjectsPanel workspace={data} />}
        {tab === 'members' && <MembersPanel workspace={data} />}
        {tab === 'labels' && <LabelsPanel workspace={data} />}
        {tab === 'history' && <AuditPanel workspace={data} />}
        {tab === 'settings' && <WorkspaceSettingsPanel workspace={data} />}
      </div>
    </div>
  );
}
