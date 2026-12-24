import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getLabels } from '../../api/labels';
import type { Member } from '../../api/members';
import { getProjectSummary } from '../../api/projects';
import type { Project } from '../../api/projects';
import { createTask, priorityLabels, taskPriorities } from '../../api/tasks';
import type { NewTask, Task, TaskPriority } from '../../api/tasks';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Segmented from '../ui/Segmented';
import Select from '../ui/Select';
import NewTaskForm from './NewTaskForm';
import TaskBoard from './TaskBoard';
import TaskList from './TaskList';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

export default function TasksPanel({ project, members, frozen, nameOf, onOpen }: {
  project: Project;
  members: Member[];
  frozen: boolean;
  nameOf: (id: string | null) => string | null;
  onOpen: (taskId: string) => void;
}) {
  const queryClient = useQueryClient();
  const refresh = useTaskRefresh(project.id);

  const [view, setView] = useState<'board' | 'list'>('board');
  const [searchText, setSearchText] = useState('');
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [assigneeUserId, setAssigneeUserId] = useState('');
  const [labelId, setLabelId] = useState('');
  const [creating, setCreating] = useState(false);

  const search = useDebouncedValue(searchText.trim());
  const filters = { search, priority, assigneeUserId, labelId };
  const filtersActive = Object.values(filters).some((v) => v !== '');

  const { data: labels = [] } = useQuery({
    queryKey: ['labels', project.workspaceId],
    queryFn: () => getLabels(project.workspaceId),
  });
  const summary = useQuery({
    queryKey: ['project-summary', project.id],
    queryFn: () => getProjectSummary(project.id),
  });

  const create = useMutation({
    mutationFn: (values: NewTask) => createTask(project.id, values),
    onSuccess: (task: Task) => {
      setCreating(false);
      queryClient.setQueryData(['task', task.id], task);
      refresh();
    },
  });
  const openCreate = () => { create.reset(); setCreating(true); };

  function clearFilters() {
    setSearchText('');
    setPriority('');
    setAssigneeUserId('');
    setLabelId('');
  }

  return (
    <div className="flex flex-col gap-4">
      {summary.data?.totalTasks === 0 ? (
        <EmptyState
          icon="tasks" title={t('No tasks yet')}
          text={frozen ? t('This project is read-only.') : t('Write down the first thing that needs doing.')}
          action={!frozen && <Button onClick={openCreate}>{t('New task')}</Button>}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-56">
              <Input
                label={t('Search tasks')} hideLabel type="search" placeholder={t('Search tasks')} maxLength={100}
                value={searchText} onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
            <div className="w-36">
              <Select label={t('Assignee')} hideLabel value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)}>
                <option value="">{t('Anyone')}</option>
                {members.map((m) => <option key={m.userId} value={m.userId}>{m.displayName}</option>)}
              </Select>
            </div>
            <div className="w-36">
              <Select label={t('Priority')} hideLabel value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority | '')}>
                <option value="">{t('Any priority')}</option>
                {taskPriorities.map((p) => <option key={p} value={p}>{priorityLabels[p]}</option>)}
              </Select>
            </div>
            {labels.length > 0 && (
              <div className="w-36">
                <Select label={t('Label')} hideLabel value={labelId} onChange={(e) => setLabelId(e.target.value)}>
                  <option value="">{t('Any label')}</option>
                  {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </Select>
              </div>
            )}
            {filtersActive && <Button variant="ghost" onClick={clearFilters}>{t('Clear')}</Button>}
            <div className="ms-auto flex items-center gap-3">
              <Segmented label={t('View')} options={[['board', t('Board')], ['list', t('List')]]} value={view} onChange={setView} />
              {!frozen && <Button icon="plus" onClick={openCreate}>{t('New task')}</Button>}
            </div>
          </div>

          {view === 'board' ? (
            <TaskBoard
              projectId={project.id} filters={filters} filtersActive={filtersActive}
              frozen={frozen} nameOf={nameOf} onOpen={(task) => onOpen(task.id)}
            />
          ) : (
            // The key returns to page 1 when a filter changes.
            <TaskList
              key={JSON.stringify(filters)}
              projectId={project.id} filters={filters} nameOf={nameOf} onOpen={(task) => onOpen(task.id)}
            />
          )}
        </>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title={t('New task')}>
        <NewTaskForm
          members={members} loading={create.isPending} error={create.error}
          onSubmit={(v) => create.mutate(v)} onCancel={() => setCreating(false)}
        />
      </Modal>
    </div>
  );
}
