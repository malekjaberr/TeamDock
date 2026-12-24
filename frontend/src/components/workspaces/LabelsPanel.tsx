import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createLabel, deleteLabel, getLabels, updateLabel } from '../../api/labels';
import type { Label, LabelColor } from '../../api/labels';
import type { Workspace } from '../../api/workspaces';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import LabelChip from '../ui/LabelChip';
import Modal from '../ui/Modal';
import Panel from '../ui/Panel';
import { SkeletonRows } from '../ui/Skeleton';
import LabelForm from './LabelForm';
import { t } from '../../lib/i18n';

export default function LabelsPanel({ workspace }: { workspace: Workspace }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Label | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Label | null>(null);
  const editable = !workspace.isArchived;

  const labels = useQuery({ queryKey: ['labels', workspace.id], queryFn: () => getLabels(workspace.id) });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['labels', workspace.id] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['task'] });
  };

  const save = useMutation({
    mutationFn: ({ name, color }: { name: string; color: LabelColor }) =>
      editing && editing !== 'new'
        ? updateLabel(workspace.id, editing.id, name, color)
        : createLabel(workspace.id, name, color),
    onSuccess: () => { setEditing(null); refresh(); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteLabel(workspace.id, id),
    onSuccess: () => { setDeleting(null); refresh(); },
  });

  const open = (target: Label | 'new') => { save.reset(); setEditing(target); };

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      {labels.isPending && <SkeletonRows />}
      {labels.isError && <ErrorState error={labels.error} onRetry={() => labels.refetch()} />}
      {labels.data?.length === 0 && (
        <EmptyState
          icon="tag" title={t('No labels yet')}
          text={t('Labels sort tasks your own way, such as bug, design or urgent. They are shared by all projects here.')}
          action={editable && <Button onClick={() => open('new')}>{t('New label')}</Button>}
        />
      )}
      {!!labels.data?.length && (
        <Panel
          flush title={t('Labels')} description={t('Shared by all projects in this workspace.')}
          actions={editable && <Button icon="plus" size="sm" onClick={() => open('new')}>{t('New label')}</Button>}
        >
          <ul className="divide-y divide-line border-t border-line">
            {labels.data.map((l) => (
              <li key={l.id} className="flex min-h-12 items-center justify-between gap-3 px-5 py-1.5">
                <LabelChip label={l} />
                {editable && (
                  <span className="flex">
                    <IconButton icon="edit" size="sm" label={t('Edit {0}', l.name)} onClick={() => open(l)} />
                    {workspace.role === 'Owner' && (
                      <IconButton
                        icon="trash" size="sm" label={t('Delete {0}', l.name)}
                        onClick={() => { remove.reset(); setDeleting(l); }}
                      />
                    )}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('New label') : t('Edit label')}>
        <LabelForm
          initialName={editing && editing !== 'new' ? editing.name : ''}
          initialColor={editing && editing !== 'new' ? editing.color : 'Blue'}
          submitLabel={editing === 'new' ? t('Create label') : t('Save changes')}
          loading={save.isPending}
          error={save.error}
          onSubmit={(name, color) => save.mutate({ name, color })}
          onCancel={() => setEditing(null)}
        />
      </Modal>
      <ConfirmModal
        open={deleting !== null}
        title={t('Delete this label?')}
        message={t('"{0}" is removed from every task that has it.', deleting?.name ?? '')}
        confirmLabel={t('Delete label')}
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
