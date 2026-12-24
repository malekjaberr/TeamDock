import type { ButtonHTMLAttributes } from 'react';
import Icon from './Icon';
import type { IconName } from './Icon';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: IconName;
  label: string;
  size?: 'sm' | 'md';
};

export default function IconButton({ icon, label, size = 'md', className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors
        hover:bg-raised hover:text-fg disabled:cursor-not-allowed disabled:opacity-40
        ${size === 'sm' ? 'size-8' : 'size-10'} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={size === 'sm' ? 16 : 18} />
    </button>
  );
}
