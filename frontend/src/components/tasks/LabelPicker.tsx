import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { createLabel, getLabels } from '../../api/labels';
import type { LabelColor } from '../../api/labels';
import { setTaskLabels } from '../../api/tasks';
import type { Task } from '../../api/tasks';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import LabelChip from '../ui/LabelChip';
import Popover from '../ui/Popover';
import LabelForm from '../workspaces/LabelForm';
import { t } from '../../lib/i18n';

export default function LabelPicker({ task, workspaceId, disabled, onSaved }: {
  task: Task;
  workspaceId: string;
  disabled: boolean;
  onSaved: (task: Task) => void;
}) {
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const { data: labels = [] } = useQuery({ queryKey: ['labels', workspaceId], queryFn: () => getLabels(workspaceId) });
  const selected = task.labels.map((l) => l.id);

  const save = useMutation({ mutationFn: (ids: string[]) => setTaskLabels(task.id, ids), onSuccess: onSaved });
  const create = useMutation({
    mutationFn: async ({ name, color }: { name: string; color: LabelColor }) => {
      const label = await createLabel(workspaceId, name, color);
      return setTaskLabels(task.id, [...selected, label.id]);
    },
    onSuccess: (updated) => { setAdding(false); onSaved(updated); },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['labels', workspaceId] }),
  });

  const toggle = (id: string) =>
    save.mutate(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{t('Labels')}</span>
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1">{task.labels.map((l) => <LabelChip key={l.id} label={l} />)}</div>
      )}
      {disabled && task.labels.length === 0 && <span className="text-fg-muted">{t('None')}</span>}
      {!disabled && (
        <Popover
          align="end"
          className="w-60"
          trigger={(props) => <Button variant="secondary" size="sm" icon="tag" {...props}>{task.labels.length ? t('Change labels') : t('Add labels')}</Button>}
        >
          {() => (
            <div className="flex flex-col gap-2 p-3">
              {save.error && <Alert>{bannerMessage(save.error)}</Alert>}
              {adding ? (
                <LabelForm
                  submitLabel={t('Create label')} loading={create.isPending} error={create.error}
                  onSubmit={(name, color) => create.mutate({ name, color })} onCancel={() => setAdding(false)}
                />
              ) : (
                <>
                  {labels.length === 0 && <p className="text-sm text-fg-muted">{t('This workspace has no labels yet.')}</p>}
                  <div className="max-h-56 overflow-y-auto">
                    {labels.map((l) => (
                      <label key={l.id} className="flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-raised">
                        <input
                          type="checkbox" className="size-4" checked={selected.includes(l.id)} disabled={save.isPending}
                          onChange={() => toggle(l.id)}
                        />
                        <LabelChip label={l} />
                      </label>
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" icon="plus" onClick={() => { create.reset(); setAdding(true); }}>{t('New label')}</Button>
                </>
              )}
            </div>
          )}
        </Popover>
      )}
    </div>
  );
}
