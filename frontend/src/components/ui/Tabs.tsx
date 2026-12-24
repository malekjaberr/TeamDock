import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { isArabic } from '../../lib/i18n';

export type TabItem<T extends string> = { id: T; label: string; count?: number | string };

export default function Tabs<T extends string>({ label, items, value, onChange }: {
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function handleKey(event: KeyboardEvent, index: number) {
    const step = (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0) * (isArabic ? -1 : 1);
    if (!step) return;
    const next = (index + step + items.length) % items.length;
    refs.current[next]?.focus();
    onChange(items[next].id);
  }

  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((item, i) => (
        <button
          key={item.id}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          tabIndex={value === item.id ? 0 : -1}
          onClick={() => onChange(item.id)}
          onKeyDown={(e) => handleKey(e, i)}
          className={`min-h-10 shrink-0 border-b-2 px-3 font-medium outline-offset-[-2px] transition-colors ${
            value === item.id ? 'border-brand text-fg' : 'border-transparent text-fg-muted hover:text-fg'
          }`}
        >
          {item.label}
          {!!item.count && <span dir="ltr" className="ms-2 rounded bg-raised px-1.5 py-0.5 text-xs text-fg-muted">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}
