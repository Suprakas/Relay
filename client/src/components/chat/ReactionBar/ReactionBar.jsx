import { useEffect, useRef } from 'react';
import { REACTIONS } from '../../../lib/events';
import './ReactionBar.css';

/** The six quick reactions, shown above a message. Closes on pick, Esc or outside click. */
export default function ReactionBar({ onPick, onClose, align = 'start' }) {
  const ref = useRef(null);

  useEffect(() => {
    const away = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);

  return (
    <div className={`reaction-bar reaction-bar--${align}`} ref={ref} role="menu">
      {REACTIONS.map((emoji, i) => (
        <button
          key={emoji}
          type="button"
          role="menuitem"
          style={{ animationDelay: `${i * 30}ms` }}
          onClick={() => {
            onPick(emoji);
            onClose();
          }}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
