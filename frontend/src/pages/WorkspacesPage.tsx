import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications } from '../api/activity';
import { getMyInvitations } from '../api/members';
import { getMyTasks } from '../api/myTasks';
import { createWorkspace, getDashboard, getWorkspaces } from '../api/workspaces';
import { useAuth } from '../auth/useAuth';
import MyRoutes from '../components/dashboard/MyRoutes';
import WeekStrip from '../components/dashboard/WeekStrip';
import WorkspaceGrid from '../components/dashboard/WorkspaceGrid';
import NotificationList from '../components/NotificationList';
import StepBar from '../components/roadmap/StepBar';
import { CommentCount, DueDate } from '../components/tasks/taskDisplay';
import Alert from '../components/ui/Alert';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import Flag from '../components/ui/Flag';
import Icon from '../components/ui/Icon';
import Modal from '../components/ui/Modal';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import { SkeletonRows } from '../components/ui/Skeleton';
import WorkspaceForm from '../components/workspaces/WorkspaceForm';
import { locale, t } from '../lib/i18n';

const openTasks = {
  status: '', priority: '', workspaceId: '', search: '', due: '',
  includeCompleted: false, includeArchived: false, page: 1, pageSize: 20,
} as const;

const moreLink = 'text-sm font-medium text-fg-muted hover:text-fg hover:underline';

function greeting(name: string) {
  const hour = new Date().getHours();
  return hour < 12 ? t('Good morning, {0}', name) : t('Good evening, {0}', name);
}

export default function WorkspacesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [creating, setCreating] = useState(false);

  const workspaces = useQuery({ queryKey: ['workspaces'], queryFn: getWorkspaces });
  const invitations = useQuery({ queryKey: ['my-invitations', null], queryFn: () => getMyInvitations(null) });
  const dashboard = useQuery({ queryKey: ['my-tasks', 'dashboard'], queryFn: getDashboard });
  const tasks = useQuery({ queryKey: ['my-tasks', openTasks], queryFn: () => getMyTasks(openTasks) });
  const news = useQuery({ queryKey: ['notifications', 'latest'], queryFn: () => getNotifications(false, 1, 8) });

  const create = useMutation({
    mutationFn: (v: { name: string; description: string }) => createWorkspace(v.name, v.description),
    onSuccess: (workspace) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      navigate(`/app/workspaces/${workspace.id}`);
    },
  });
  const openCreate = () => { create.reset(); setCreating(true); };

  const active = workspaces.data?.filter((w) => !w.isArchived) ?? [];
  const archived = workspaces.data?.filter((w) => w.isArchived) ?? [];
  const invited = invitations.data?.length ?? 0;
  const overdue = dashboard.data?.overdue ?? 0;
  const mine = tasks.data?.items ?? [];
  const routes = mine.filter((x) => x.planTotal > 0).slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={greeting(user?.displayName ?? '')}
        lead={new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={<Button icon="plus" onClick={openCreate}>{t('New workspace')}</Button>}
      />

      {invited > 0 && (
        <Alert tone="info" action={<Link to="/app/invitations" className="font-medium underline underline-offset-4">{t('View invitations')}</Link>}>
          {t('You have {0} invitations to join workspaces.', invited)}
        </Alert>
      )}
      {overdue > 0 && (
        <Alert action={<Link to="/app/tasks" className="font-medium underline underline-offset-4">{t('Show them')}</Link>}>
          {t('{0} of your tasks are overdue.', overdue)}
        </Alert>
      )}

      {workspaces.isPending && <SkeletonRows rows={3} className="h-28" />}
      {workspaces.isError && <ErrorState error={workspaces.error} onRetry={() => workspaces.refetch()} />}
      {workspaces.data?.length === 0 && (
        <EmptyState
          icon="home"
          title={t('No workspaces yet')}
          text={t('A workspace holds one team with its projects, tasks and files.')}
          action={<Button onClick={openCreate}>{t('New workspace')}</Button>}
        />
      )}

      {active.length > 0 && (
        <>
          <WeekStrip />

          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-6">
              <Panel flush title={t('Next for you')} actions={<Link to="/app/tasks" className={moreLink}>{t('All my tasks')}</Link>}>
                {tasks.isPending && <div className="px-5 pb-5"><SkeletonRows /></div>}
                {tasks.data && mine.length === 0 && (
                  <p className="border-t border-line px-5 py-10 text-center text-fg-muted">{t('Nothing is assigned to you right now.')}</p>
                )}
                {mine.length > 0 && (
                  <ul className="divide-y divide-line border-t border-line">
                    {mine.slice(0, 6).map((x) => (
                      <li key={x.id}>
                        <Link
                          to={`/app/projects/${x.projectId}?task=${x.id}`}
                          className="flex items-center gap-3.5 px-5 py-3 outline-offset-[-2px] transition-colors hover:bg-raised"
                        >
                          <Flag id={x.workspaceId} size={26} />
                          <span className="min-w-0 flex-1">
                            <span dir="auto" className="block truncate font-medium">{x.title}</span>
                            <span dir="auto" className="block truncate text-sm text-fg-muted">{x.projectName}</span>
                          </span>
                          <CommentCount count={x.commentCount} />
                          {x.planTotal > 0 && <span className="hidden w-28 sm:block"><StepBar done={x.planDone} total={x.planTotal} /></span>}
                          <DueDate date={x.dueDate} status={x.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              {routes.length > 0 && <MyRoutes tasks={routes} />}
            </div>

            <Panel flush title={t("What's new")} actions={<Link to="/app/notifications" className={moreLink}>{t('See all')}</Link>}>
              <div className="border-t border-line">
                {news.isPending && <div className="p-5"><SkeletonRows /></div>}
                {news.data?.items.length === 0 && (
                  <p className="px-5 py-10 text-center text-fg-muted">{t('Assignments, comments and invitations appear here.')}</p>
                )}
                {news.data && <NotificationList items={news.data.items} />}
              </div>
            </Panel>
          </div>

          <section aria-labelledby="workspaces" className="flex flex-col gap-3">
            <h2 id="workspaces" className="font-display text-lg font-semibold">{t('Workspaces')}</h2>
            <WorkspaceGrid items={active} stats={dashboard.data?.workspaces} />
          </section>
        </>
      )}

      {archived.length > 0 && (
        <details className="group">
          <summary className="flex w-fit items-center gap-2 py-2 text-fg-muted hover:text-fg">
            <Icon name="chevron" size={14} className="transition-transform group-open:rotate-90" />
            {t('Archived ({0})', archived.length)}
          </summary>
          <WorkspaceGrid items={archived} />
        </details>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t('New workspace')}>
        <WorkspaceForm
          submitLabel={t('Create workspace')}
          loading={create.isPending}
          error={create.error}
          onSubmit={(name, description) => create.mutate({ name, description })}
          onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  );
}
