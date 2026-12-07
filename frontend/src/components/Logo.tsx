type LogoProps = {
  size?: number;
  withText?: boolean;
};

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" role="img" aria-label="TeamDock logo">
      <rect width="36" height="36" rx="10" fill="#E11D2E" />
      <rect x="8" y="10" width="20" height="5" rx="2" fill="#fff" />
      <rect x="15.5" y="15" width="5" height="12" rx="2" fill="#fff" />
      <circle cx="28" cy="8" r="3" fill="#F5A524" />
    </svg>
  );
}

export default function Logo({ size = 36, withText = true }: LogoProps) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark size={size} />
      {withText && (
        <span className="font-display text-xl font-bold tracking-tight">TeamDock</span>
      )}
    </span>
  );
}