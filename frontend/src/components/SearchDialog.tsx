import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { search } from '../api/activity';
import type { SearchGroup, SearchHit } from '../api/activity';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import Flag from './ui/Flag';
import Icon from './ui/Icon';
import type { IconName } from './ui/Icon';
import Modal from './ui/Modal';
import { t } from '../lib/i18n';

const groups: { key: SearchGroup; label: string; icon: IconName }[] = [
  { key: 'tasks', label: t('Tasks'), icon: 'tasks' },
  { key: 'projects', label: t('Projects'), icon: 'board' },
  { key: 'workspaces', label: t('Workspaces'), icon: 'home' },
  { key: 'comments', label: t('Comments'), icon: 'comment' },
  { key: 'files', label: t('Files'), icon: 'file' },
];

function linkOf(group: SearchGroup, hit: SearchHit) {
  if (group === 'workspaces') return `/app/workspaces/${hit.workspaceId}`;
  if (group === 'files') return `/app/projects/${hit.projectId}?tab=files`;
  return `/app/projects/${hit.projectId}${hit.taskId ? `?task=${hit.taskId}` : ''}`;
}

function Results({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const list = useRef<HTMLDivElement>(null);
  const [text, setText] = useState('');
  const q = useDebouncedValue(text.trim(), 250);
  const enabled = q.length >= 2;

  const { data, isFetching, isError } = useQuery({
    queryKey: ['search', q],
    queryFn: () => search(q),
    enabled,
    placeholderData: keepPreviousData,
  });
  const found = enabled && data ? groups.filter((g) => data[g.key].length > 0) : [];

  // The arrow keys walk through the results, as in any launcher.
  function handleKey(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = [...(list.current?.querySelectorAll('button') ?? [])];
    if (!items.length) return;
    event.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  }

  return (
    <div onKeyDown={handleKey} className="flex flex-col gap-4">
      <input
        dir="auto"
        type="search"
        aria-label={t('Search everything')}
        placeholder={t('Tasks, projects, comments and files')}
        value={text}
        maxLength={100}
        onChange={(e) => setText(e.target.value)}
        className="control min-h-11"
      />
      <div ref={list} aria-live="polite" className={`flex min-h-40 flex-col gap-4 ${isFetching ? 'opacity-70' : ''}`}>
        {!enabled && <p className="py-10 text-center text-fg-muted">{t('Type at least 2 characters.')}</p>}
        {enabled && isError && <p className="py-10 text-center text-fg-muted">{t('Search is not available right now. Try again.')}</p>}
        {enabled && data && found.length === 0 && (
          <p className="py-10 text-center text-fg-muted">{t('Nothing matches “{0}”.', q)}</p>
        )}
        {found.map((g) => (
          <section key={g.key} aria-label={g.label}>
            <h3 className="px-3 pb-1 text-sm text-fg-muted">{g.label}</h3>
            {data![g.key].map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => { onClose(); navigate(linkOf(g.key, hit)); }}
                className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-start outline-offset-[-2px] hover:bg-raised"
              >
                {g.key === 'workspaces' ? <Flag id={hit.id} size={18} /> : <Icon name={g.icon} className="text-fg-muted" />}
                <span className="min-w-0">
                  <span dir="auto" className="block truncate">{hit.title}</span>
                  {hit.context && <span dir="auto" className="block truncate text-sm text-fg-muted">{hit.context}</span>}
                </span>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={t('Search')}>
      <Results onClose={onClose} />
    </Modal>
  );
}
