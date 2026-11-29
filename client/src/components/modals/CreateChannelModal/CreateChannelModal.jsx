import { useState } from 'react';
import Modal from '../Modal/Modal';
import Button from '../../ui/Button/Button';

const slugify = (value) => value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

export default function CreateChannelModal({ onCreate, onClose }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (name.length < 2) {
      setError('Use at least 2 characters');
      return;
    }
    setBusy(true);
    try {
      await onCreate({ name, description });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Create a channel" onClose={onClose}>
      <form onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
        <label className="field">
          <span className="field__label">Name</span>
          <input
            className="field__input"
            value={name}
            maxLength={30}
            placeholder="design-review"
            aria-invalid={Boolean(error) || undefined}
            onChange={(e) => {
              setName(slugify(e.target.value));
              setError('');
            }}
          />
          {error && <span className="field__error">{error}</span>}
        </label>
        <label className="field">
          <span className="field__label">Description</span>
          <input
            className="field__input"
            value={description}
            maxLength={140}
            placeholder="What's this channel about?"
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="modal__actions">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Create ✨
          </Button>
        </div>
      </form>
    </Modal>
  );
}
