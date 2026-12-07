import type { ReactNode } from 'react';

export default function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-brand-500/50 bg-brand-500/10 px-4 py-3 text-sm text-brand-400"
    >
      {children}
    </div>
  );
}