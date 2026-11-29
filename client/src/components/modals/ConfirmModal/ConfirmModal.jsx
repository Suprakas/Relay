import { useState } from 'react';
import Modal from '../Modal/Modal';
import Button from '../../ui/Button/Button';

export default function ConfirmModal({ title, body, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} size="sm">
      <p style={{ color: 'var(--text-2)' }}>{body}</p>
      {error && <p className="form-alert" style={{ marginTop: 12 }}>{error}</p>}
      <div className="modal__actions">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirm} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
