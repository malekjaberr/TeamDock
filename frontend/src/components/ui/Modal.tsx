import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import IconButton from './IconButton';
import { t } from '../../lib/i18n';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** sheet: a full-height panel on the right, for details that need room. */
  variant?: 'modal' | 'sheet';
  actions?: ReactNode;
  children: ReactNode;
};

const shapes = {
  modal: 'm-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg rounded-panel border',
  sheet: 'sheet my-0 me-0 ms-auto h-dvh max-h-none w-full max-w-4xl border-s',
};

export default function Modal({ open, onClose, title, variant = 'modal', actions, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The browser focuses the first button, which is Close. Start in the form instead.
      if (variant === 'modal') dialog.querySelector<HTMLElement>('input:not([hidden]), textarea, select')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, variant]);

  return (
    <dialog
      ref={ref}
      // The parent decides: it may ask about unsaved text first.
      // Nested dialogs and file inputs bubble these events through React.
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onClose={(e) => {
        // A browser may close it anyway on a second Escape. Stay in step with `open`.
        if (e.target !== ref.current || !open) return;
        ref.current.showModal();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className={`overflow-y-auto border-line bg-panel p-0 text-fg ${shapes[variant]}`}
    >
      {open && (
        <>
          <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-panel py-2.5 ps-5 pe-3">
            <h2 dir="auto" className="min-w-0 truncate font-semibold">{title}</h2>
            <div className="flex items-center gap-1">
              {actions}
              <IconButton icon="close" label={t('Close')} onClick={onClose} />
            </div>
          </div>
          <div className="p-5">{children}</div>
        </>
      )}
    </dialog>
  );
}
