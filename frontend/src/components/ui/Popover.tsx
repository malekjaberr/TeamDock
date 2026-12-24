import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

/** A panel anchored to its trigger. Closes on Escape and on a click outside. */
export default function Popover({ trigger, children, align = 'end', side = 'bottom', className = 'w-64' }: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  side?: 'top' | 'bottom';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // keep a surrounding dialog open
      setOpen(false);
      root.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open })}
      {open && (
        <div
          className={`absolute z-30 text-start max-w-[calc(100vw-2rem)] rounded-panel border border-line bg-panel shadow-xl shadow-black/25
            ${align === 'end' ? 'end-0' : 'start-0'} ${side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'} ${className}`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
