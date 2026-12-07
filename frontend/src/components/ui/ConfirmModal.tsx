import { bannerMessage } from '../../api/fieldErrors';
import Alert from './Alert';
import Button from './Button';
import Modal from './Modal';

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
      <p className="text-fg-muted">{message}</p>
      {banner && <Alert>{banner}</Alert>}
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}