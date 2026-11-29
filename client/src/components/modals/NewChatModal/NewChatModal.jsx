import { useMemo, useState } from 'react';
import Modal from '../Modal/Modal';
import Avatar from '../../ui/Avatar/Avatar';
import { lastSeenLabel } from '../../../lib/format';
import './NewChatModal.css';

export default function NewChatModal({ users, me, online, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  // Online people first, then alphabetical.
  const people = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(users)
      .filter((u) => u.id !== me && u.name.toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(online[b.id])) - Number(Boolean(online[a.id])) || a.name.localeCompare(b.name));
  }, [users, me, online, query]);

  const pick = async (user) => {
    try {
      await onPick(user.id);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title="New chat" onClose={onClose}>
      <input
        className="field__input"
        type="search"
        placeholder="🔍 Search people"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Search people"
      />
      {error && <p className="form-alert" style={{ marginTop: 10 }}>{error}</p>}
      <ul className="people">
        {people.map((user) => (
          <li key={user.id}>
            <button type="button" className="people__item" onClick={() => pick(user)}>
              <Avatar user={user} size={38} online={Boolean(online[user.id])} />
              <span className="people__name">{user.name}</span>
              <span className={online[user.id] ? 'people__status people__status--on' : 'people__status'}>
                {online[user.id] ? 'online' : lastSeenLabel(user.lastSeen)}
              </span>
            </button>
          </li>
        ))}
        {people.length === 0 && <li className="people__empty">No one matches “{query}”.</li>}
      </ul>
    </Modal>
  );
}
