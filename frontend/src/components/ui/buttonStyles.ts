export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover',
  secondary: 'border border-line bg-panel text-fg hover:border-line-strong hover:bg-raised',
  ghost: 'text-fg-muted hover:bg-raised hover:text-fg',
  danger: 'border border-brand-text/40 text-brand-text hover:bg-brand-text/10',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 text-sm',
  md: 'min-h-10 px-4',
};

/** Also used by links that look like buttons, so no button is ever nested in a link. */
export const buttonClass = (variant: ButtonVariant = 'primary', size: ButtonSize = 'md') =>
  `inline-flex items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap transition-colors
   disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]}`;
