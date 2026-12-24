/** A pier in the shape of a T, one boat moored and one coming in. */
export function LogoMark({ size = 32, arriving = false }: { size?: number; arriving?: boolean }) {
  const hull = 'c0 0 3.700 2.700 3.700 6.200v8.300a1 1 0 0 1-1 1h-5.400a1 1 0 0 1-1-1v-8.300c0-3.500 3.700-6.200 3.700-6.200z';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0 overflow-visible">
      <path d="M2 3h28v5H18.500v21h-5V8H2z" fill="currentColor" />
      <path d={`M7 11${hull}`} fill="var(--color-brand)" />
      <path d={`M25 13.500${hull}`} fill="var(--color-signal)" className={arriving ? 'boat-arriving' : ''} />
    </svg>
  );
}

export default function Logo({ size = 28, arriving }: { size?: number; arriving?: boolean }) {
  return (
    <span dir="ltr" className="inline-flex items-center gap-2.5">
      <LogoMark size={size} arriving={arriving} />
      <span className="font-display text-lg leading-none font-semibold">TeamDock</span>
    </span>
  );
}
