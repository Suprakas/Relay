import { useState } from 'react';
import Modal from '../Modal/Modal';
import Avatar from '../../ui/Avatar/Avatar';
import Button from '../../ui/Button/Button';
import { THEMES, useTheme } from '../../../context/ThemeContext';
import './ProfileModal.css';

const COLORS = ['violet', 'pink', 'green', 'amber', 'sky'];

export default function ProfileModal({ user, onSave, onLogout, onClose }) {
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user.name);
  const [color, setColor] = useState(user.color);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const startTheme = useState(theme)[0];

  const cancel = () => {
    setTheme(startTheme); // themes preview live, so undo on cancel
    onClose();
  };

  const save = async () => {
    if (name.trim().length < 2) {
      setError('Use at least 2 characters');
      return;
    }
    setBusy(true);
    try {
      await onSave({ name: name.trim(), color, theme });
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Your profile" onClose={cancel}>
      <div className="profile">
        <Avatar user={{ name, color }} size={60} />
        <div className="profile__fields">
          <input className="field__input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Display name" />
          <span className="profile__email">{user.email}</span>
        </div>
      </div>

      <p className="profile__label">Avatar colour</p>
      <div className="profile__colors">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={`profile__color avatar--${c}${c === color ? ' is-on' : ''}`}
            onClick={() => setColor(c)}
            aria-label={c}
            aria-pressed={c === color}
          />
        ))}
      </div>

      <p className="profile__label">Theme</p>
      <div className="profile__themes">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`profile__theme${t.id === theme ? ' is-on' : ''}`}
            onClick={() => setTheme(t.id)}
            aria-pressed={t.id === theme}
          >
            <span className={`profile__swatch profile__swatch--${t.id}`} />
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="form-alert" style={{ marginTop: 12 }}>{error}</p>}
      <div className="modal__actions profile__actions">
        <Button variant="ghost" onClick={onLogout} style={{ color: 'var(--danger)' }}>
          ⏻ Log out
        </Button>
        <Button onClick={save} loading={busy}>
          Save
        </Button>
      </div>
    </Modal>
  );
}
