import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { createTask } from '../../api/tasks';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import AddLine from './AddLine';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

/** Adds tasks to the board by title only; the rest can be filled in later. */
export default function QuickAdd({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const refresh = useTaskRefresh(projectId);
  const add = useMutation({
    mutationFn: (title: string) =>
      createTask(projectId, { title, description: '', priority: 'Medium', assigneeUserId: '', dueDate: '' }),
    onSuccess: refresh,
  });

  if (!open) {
    return <Button variant="ghost" size="sm" icon="plus" className="justify-start" onClick={() => setOpen(true)}>{t('Add a task')}</Button>;
  }
  return (
    <div className="flex flex-col gap-2">
      {add.error && <Alert>{bannerMessage(add.error)}</Alert>}
      <AddLine autoFocus label={t('Task title')} placeholder={t('Task title')} loading={add.isPending} onAdd={add.mutateAsync} onCancel={() => setOpen(false)} />
    </div>
  );
}
