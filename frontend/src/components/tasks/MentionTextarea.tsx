import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Member } from '../../api/members';
import Avatar from '../ui/Avatar';
import Textarea from '../ui/Textarea';
import { t } from '../../lib/i18n';

/** Textarea that suggests members while "@name" is being typed. */
export default function MentionTextarea({ label, hideLabel, value, onChange, members, error, placeholder }: {
  label: string;
  hideLabel?: boolean;
  value: string;
  onChange: (value: string) => void;
  members: Member[];
  error?: string;
  placeholder?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  const typed = caret === null ? null : /(?:^|\s)@([^\s@]{0,30})$/.exec(value.slice(0, caret));
  const query = typed?.[1].toLowerCase();
  const matches = query === undefined ? [] : members.filter((m) => m.displayName.toLowerCase().includes(query)).slice(0, 6);
  const index = Math.min(active, matches.length - 1);

  function pick(member: Member) {
    const start = caret! - typed![1].length;
    const next = `${value.slice(0, start)}${member.displayName} ${value.slice(caret!)}`;
    const position = start + member.displayName.length + 1;
    onChange(next);
    setCaret(null);
    requestAnimationFrame(() => {
      const area = root.current?.querySelector('textarea');
      area?.focus();
      area?.setSelectionRange(position, position);
    });
  }

  function handleKey(event: KeyboardEvent) {
    if (!matches.length) return;
    if (event.key === 'ArrowDown') setActive((index + 1) % matches.length);
    else if (event.key === 'ArrowUp') setActive((index - 1 + matches.length) % matches.length);
    else if (event.key === 'Enter' || event.key === 'Tab') pick(matches[index]);
    else if (event.key === 'Escape') setCaret(null);
    else return;
    event.preventDefault();
  }

  return (
    <div ref={root} className="relative">
      <Textarea
        {...{ label, hideLabel, error, placeholder }}
        maxLength={2000}
        value={value}
        onChange={(e) => { onChange(e.target.value); setCaret(e.target.selectionStart); setActive(0); }}
        onKeyDown={handleKey}
        onBlur={() => setCaret(null)}
      />
      {matches.length > 0 && (
        <ul role="listbox" aria-label={t('Mention a member')} className="absolute bottom-full start-0 z-30 mb-1 w-64 rounded-panel border border-line bg-panel p-1 shadow-xl shadow-black/25">
          {matches.map((m, i) => (
            <li
              key={m.userId}
              role="option"
              aria-selected={i === index}
              // mousedown, because the blur of a click would close the list first
              onMouseDown={(e) => { e.preventDefault(); pick(m); }}
              className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 ${i === index ? 'bg-raised' : ''}`}
            >
              <Avatar name={m.displayName} size={24} />
              <span dir="auto" className="truncate">{m.displayName}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
