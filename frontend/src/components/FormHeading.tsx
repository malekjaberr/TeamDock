import type { ReactNode } from 'react';

export default function FormHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      {children && <p className="text-fg-muted">{children}</p>}
    </div>
  );
}
