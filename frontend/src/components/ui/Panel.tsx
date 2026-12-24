import type { ReactNode } from 'react';

/** A titled section. Sections without a title are plain containers. */
export default function Panel({ title, description, actions, flush = false, children }: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** No inner padding, for lists that run edge to edge. */
  flush?: boolean;
  children?: ReactNode;
}) {
  return (
    <section aria-label={title} className="min-w-0 rounded-panel border border-line bg-panel">
      {(title || actions) && (
        <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-4 ${children ? '' : 'pb-4'}`}>
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold">{title}</h2>}
            {description && <p className="max-w-prose text-sm text-fg-muted">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children && <div className={flush ? 'pt-3' : 'px-5 pt-4 pb-5'}>{children}</div>}
    </section>
  );
}
