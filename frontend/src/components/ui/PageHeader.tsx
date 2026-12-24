import type { ReactNode } from 'react';

export default function PageHeader({ title, lead, media, badges, actions }: {
  title: string;
  lead?: string | null;
  media?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        {media}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 dir="auto" className="font-display text-2xl font-semibold break-words">{title}</h1>
            {badges}
          </div>
          {lead && <p dir="auto" className="line-clamp-2 max-w-prose text-fg-muted">{lead}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
