import { useEffect, useRef, useState } from 'react';
import './ConnectionBanner.css';

const TEXT = {
  connecting: { icon: '⏳', label: 'Connecting…', tone: 'info' },
  reconnecting: { icon: '🔄', label: 'Reconnecting… messages will send when you’re back', tone: 'warn' },
  offline: { icon: '📴', label: 'You’re offline', tone: 'danger' },
  back: { icon: '✓', label: 'Back online', tone: 'ok' },
};

/** Slides down while the connection is down, then shows "Back online" briefly. */
export default function ConnectionBanner({ status }) {
  const [showBack, setShowBack] = useState(false);
  const wasDown = useRef(false);

  useEffect(() => {
    if (status === 'reconnecting' || status === 'offline') wasDown.current = true;
    if (status === 'connected' && wasDown.current) {
      wasDown.current = false;
      setShowBack(true);
      const id = setTimeout(() => setShowBack(false), 2000);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [status]);

  const view = status === 'connected' ? (showBack ? TEXT.back : null) : TEXT[status];
  if (!view) return null;

  return (
    <div className={`conn conn--${view.tone}`} role="status">
      <span aria-hidden="true">{view.icon}</span>
      {view.label}
    </div>
  );
}
