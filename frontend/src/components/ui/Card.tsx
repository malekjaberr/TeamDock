import type { HTMLAttributes } from 'react';

type CardProps = HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
  active?: boolean;
};

export default function Card({
  interactive = false,
  active = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border bg-ink-900 p-6 transition duration-200
        ${active ? 'border-brand-500' : 'border-ink-700'}
        ${interactive ? 'cursor-pointer hover:-translate-y-0.5 hover:border-brand-500' : ''}
        ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}