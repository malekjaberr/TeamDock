import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage, fieldError } from '../../api/fieldErrors';
import {
  acceptedFiles, createFolder, deleteFile, deleteFolder, downloadFile, getFiles, MAX_FILE_MB, updateFile,
  updateFolder, uploadFile,
} from '../../api/files';
import type { Folder, ProjectFile } from '../../api/files';
import { useAuth } from '../../auth/useAuth';
import { formatDate } from '../../lib/dates';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import { SkeletonRows } from '../ui/Skeleton';
import { t } from '../../lib/i18n';

type Entry = { kind: 'file'; item: ProjectFile } | { kind: 'folder'; item: Folder };
type Editing = Entry | 'new' | null;

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const childrenOf = (folders: Folder[], id: string | null) => folders.filter((f) => f.parentFolderId === id);

/** Folders in tree order with their depth. Skips one branch when moving it. */
function flatten(folders: Folder[], skip?: string, parent: string | null = null, depth = 0): { folder: Folder; depth: number }[] {
  return childrenOf(folders, parent)
    .filter((f) => f.id !== skip)
    .flatMap((folder) => [{ folder, depth }, ...flatten(folders, skip, folder.id, depth + 1)]);
}

function pathTo(folders: Folder[], id: string | null): Folder[] {
  const folder = folders.find((f) => f.id === id);
  return folder ? [...pathTo(folders, folder.parentFolderId), folder] : [];
}

function EntryForm({ folders, editing, currentFolderId, loading, error, onSubmit, onCancel }: {
  folders: Folder[];
  editing: Exclude<Editing, null>;
  currentFolderId: string | null;
  loading: boolean;
  error: unknown;
  onSubmit: (name: string, parentId: string | null) => void;
  onCancel: () => void;
}) {
  const isNew = editing === 'new';
  const [name, setName] = useState(isNew ? '' : editing.item.name);
  const [parent, setParent] = useState(
    (isNew ? currentFolderId : editing.kind === 'file' ? editing.item.folderId : editing.item.parentFolderId) ?? '',
  );
  const banner = error ? bannerMessage(error) : undefined;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit(name.trim(), parent || null);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {banner && <Alert>{banner}</Alert>}
      <Input
        label={t('Name')} maxLength={!isNew && editing.kind === 'file' ? 200 : 100}
        value={name} onChange={(e) => setName(e.target.value)} error={fieldError(error, 'name')}
      />
      <Select label={t('Inside')} value={parent} onChange={(e) => setParent(e.target.value)}>
        <option value="">{t('All files (top level)')}</option>
        {flatten(folders, !isNew && editing.kind === 'folder' ? editing.item.id : undefined).map(({ folder, depth }) => (
          <option key={folder.id} value={folder.id}>{'\u00A0\u00A0'.repeat(depth + 1)}{folder.name}</option>
        ))}
      </Select>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
        <Button type="submit" loading={loading} disabled={!name.trim()}>{isNew ? t('Create folder') : t('Save changes')}</Button>
      </div>
    </form>
  );
}

export default function FilesPanel({ projectId, frozen, isOwner }: { projectId: string; frozen: boolean; isOwner: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [dragging, setDragging] = useState(false);

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['files', projectId, folderId],
    queryFn: () => getFiles(projectId, folderId),
    placeholderData: keepPreviousData,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['files', projectId] });

  // One after the other: each upload is checked against the space that is left.
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      const failed: string[] = [];
      for (const file of files) {
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
          failed.push(t('{0}: larger than {1} MB.', file.name, MAX_FILE_MB));
          continue;
        }
        try {
          await uploadFile(projectId, folderId, file);
        } catch (e) {
          failed.push(`${file.name}: ${fieldError(e, 'file') ?? bannerMessage(e)}`);
        }
      }
      return failed;
    },
    onSettled: refresh,
  });
  const download = useMutation({ mutationFn: (file: ProjectFile) => downloadFile(projectId, file) });

  const save = useMutation({
    mutationFn: async ({ target, name, parent }: { target: Exclude<Editing, null>; name: string; parent: string | null }) => {
      if (target === 'new') await createFolder(projectId, name, parent);
      else if (target.kind === 'folder') await updateFolder(projectId, target.item.id, name, parent);
      else await updateFile(projectId, target.item.id, name, parent);
    },
    onSuccess: () => { setEditing(null); refresh(); },
  });
  const remove = useMutation({
    mutationFn: (e: Entry) => (e.kind === 'file' ? deleteFile(projectId, e.item.id) : deleteFolder(projectId, e.item.id)),
    onSuccess: () => { setDeleting(null); refresh(); },
  });

  function sendFiles(list: FileList | null) {
    if (list?.length) upload.mutate([...list]);
  }
  const edit = (e: Exclude<Editing, null>) => { save.reset(); setEditing(e); };
  const askDelete = (e: Entry) => { remove.reset(); setDeleting(e); };

  if (isPending) return <SkeletonRows rows={4} />;
  if (isError) {
    return <ErrorState error={error} onRetry={() => { if (folderId) setFolderId(null); else refetch(); }} />;
  }

  const folders = childrenOf(data.folders, folderId);
  const path = pathTo(data.folders, folderId);
  const empty = folders.length === 0 && data.files.length === 0;
  const row = 'grid min-h-13 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-1.5 sm:grid-cols-[minmax(0,1fr)_5rem_14rem_6.500rem]';

  return (
    <div
      onDragOver={(e) => { if (!frozen && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(e) => { if (frozen) return; e.preventDefault(); setDragging(false); sendFiles(e.dataTransfer.files); }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <nav aria-label={t('Folder path')} className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <button type="button" onClick={() => setFolderId(null)} aria-current={folderId === null || undefined} className={folderId ? 'text-fg-muted hover:text-fg hover:underline' : 'font-medium'}>
            {t('All files')}
          </button>
          {path.map((f) => (
            <span key={f.id} className="flex min-w-0 items-center gap-1">
              <Icon name="chevron" size={12} className="text-fg-muted" />
              <button type="button" dir="auto" onClick={() => setFolderId(f.id)} className={`truncate ${f.id === folderId ? 'font-medium' : 'text-fg-muted hover:text-fg hover:underline'}`}>
                {f.name}
              </button>
            </span>
          ))}
        </nav>
        {!frozen && (
          <>
            <Button variant="secondary" icon="folder" onClick={() => edit('new')}>{t('New folder')}</Button>
            <Button icon="upload" loading={upload.isPending} onClick={() => input.current?.click()}>{t('Upload files')}</Button>
            <input
              ref={input} type="file" multiple hidden accept={acceptedFiles}
              onChange={(e) => { sendFiles(e.target.files); e.target.value = ''; }}
            />
          </>
        )}
      </div>

      {!!upload.data?.length && !upload.isPending && (
        <Alert action={<IconButton icon="close" size="sm" label={t('Dismiss')} onClick={() => upload.reset()} />}>
          {upload.data.map((line) => <span key={line} className="block">{line}</span>)}
        </Alert>
      )}
      {download.error && <Alert>{bannerMessage(download.error)}</Alert>}

      <div className={`rounded-panel transition-opacity ${dragging ? 'outline-2 outline-offset-4 outline-info-text' : ''} ${isPlaceholderData ? 'opacity-60' : ''}`}>
        {empty ? (
          <EmptyState
            icon="file"
            title={dragging ? t('Drop to upload') : folderId ? t('This folder is empty') : t('No files yet')}
            text={frozen ? t('This project is read-only.') : t('Drop files here or use Upload files. Documents, images, text and zip, up to {0} MB each.', MAX_FILE_MB)}
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-panel border border-line bg-panel">
            {folders.map((f) => (
              <li key={f.id} className={row}>
                <button type="button" onClick={() => setFolderId(f.id)} className="flex min-w-0 items-center gap-3 py-1.5 text-start hover:underline">
                  <Icon name="folder" className="text-accent-text" />
                  <span dir="auto" className="truncate font-medium">{f.name}</span>
                </button>
                <span className="hidden sm:block" />
                <span className="hidden sm:block" />
                <span className="flex justify-end">
                  {!frozen && (
                    <>
                      <IconButton icon="edit" size="sm" label={t('Rename or move {0}', f.name)} onClick={() => edit({ kind: 'folder', item: f })} />
                      <IconButton icon="trash" size="sm" label={t('Delete {0}', f.name)} onClick={() => askDelete({ kind: 'folder', item: f })} />
                    </>
                  )}
                </span>
              </li>
            ))}
            {data.files.map((f) => (
              <li key={f.id} className={row}>
                <span className="flex min-w-0 items-center gap-3">
                  <Icon name="file" className="text-fg-muted" />
                  <span dir="auto" className="truncate" title={f.name}>{f.name}</span>
                </span>
                <span className="hidden text-sm text-fg-muted sm:block">{formatSize(f.size)}</span>
                <span className="hidden truncate text-sm text-fg-muted sm:block"><bdi>{f.uploadedBy}</bdi>, {formatDate(f.createdAt)}</span>
                <span className="flex justify-end">
                  <IconButton
                    icon="download" size="sm" label={t('Download {0}', f.name)}
                    disabled={download.isPending && download.variables.id === f.id}
                    onClick={() => download.mutate(f)}
                  />
                  {!frozen && <IconButton icon="edit" size="sm" label={t('Rename or move {0}', f.name)} onClick={() => edit({ kind: 'file', item: f })} />}
                  {!frozen && (isOwner || f.uploadedByUserId === user?.userId) && (
                    <IconButton icon="trash" size="sm" label={t('Delete {0}', f.name)} onClick={() => askDelete({ kind: 'file', item: f })} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-sm text-fg-muted">
        {t('This workspace uses {0} of {1}.', formatSize(data.usedBytes), formatSize(data.quotaBytes))}
      </p>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? t('New folder') : editing?.kind === 'folder' ? t('Rename or move folder') : t('Rename or move file')}
      >
        {editing && (
          <EntryForm
            folders={data.folders} editing={editing} currentFolderId={folderId}
            loading={save.isPending} error={save.error}
            onSubmit={(name, parent) => save.mutate({ target: editing, name, parent })}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>
      <ConfirmModal
        open={deleting !== null}
        title={deleting?.kind === 'folder' ? t('Delete this folder?') : t('Delete this file?')}
        message={deleting?.kind === 'folder'
          ? t('"{0}" and everything inside it are permanently deleted.', deleting.item.name)
          : t('"{0}" is permanently deleted.', deleting?.item.name ?? '')}
        confirmLabel={deleting?.kind === 'folder' ? t('Delete folder') : t('Delete file')}
        loading={remove.isPending}
        error={remove.error}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
