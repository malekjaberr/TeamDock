import { bannerMessage } from '../../api/fieldErrors';
import Alert from './Alert';
import Button from './Button';
import Modal from './Modal';
import { t } from '../../lib/i18n';

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  loading: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
};

export default function ConfirmModal({
  open, title, message, confirmLabel, loading, error, onConfirm, onClose,
}: Props) {
  const banner = error ? bannerMessage(error) : undefined;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-5">
        <p dir="auto" className="break-words text-fg-muted">{message}</p>
        {banner && <Alert>{banner}</Alert>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
          <Button loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}
