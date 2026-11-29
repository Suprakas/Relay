import { memo, useRef, useState } from 'react';
import Avatar from '../../ui/Avatar/Avatar';
import Reactions from '../Reactions/Reactions';
import ReactionBar from '../ReactionBar/ReactionBar';
import { formatTime } from '../../../lib/format';
import './MessageItem.css';

const LONG_PRESS_MS = 450;

const STATUS_ICON = { sending: '🕒', sent: '✓✓' };

/**
 * One chat message. Memoised: when a new message arrives, the existing ones
 * don't re-render (their props are unchanged).
 */
function MessageItem({ message, sender, isMine, showHeader, me, onReact, onRetry }) {
  const [barOpen, setBarOpen] = useState(false);
  const pressTimer = useRef(null);

  // Touch: hold a message to react, like WhatsApp.
  const startPress = (e) => {
    if (e.pointerType !== 'touch') return;
    pressTimer.current = setTimeout(() => setBarOpen(true), LONG_PRESS_MS);
  };
  const cancelPress = () => clearTimeout(pressTimer.current);

  const failed = message.status === 'failed';
  // Only messages that just arrived animate in; history appears instantly.
  const isFresh = Date.now() - new Date(message.createdAt).getTime() < 10000;

  return (
    <div className={`msg${isMine ? ' msg--mine' : ''}${showHeader ? ' msg--first' : ''}${isFresh ? ' msg--fresh' : ''}`}>
      {!isMine && (
        <div className="msg__avatar">{showHeader && <Avatar user={sender} size={34} />}</div>
      )}

      <div className="msg__stack">
        <div
          className={`msg__bubble${failed ? ' msg__bubble--failed' : ''}`}
          onPointerDown={startPress}
          onPointerUp={cancelPress}
          onPointerLeave={cancelPress}
          onPointerMove={cancelPress}
          onContextMenu={(e) => barOpen && e.preventDefault()}
        >
          {!isMine && showHeader && (
            <div className={`msg__name avatar-text--${sender ? sender.color : 'violet'}`}>{sender ? sender.name : 'Someone'}</div>
          )}
          <span className="msg__text">{message.text}</span>
          <span className="msg__meta">
            {formatTime(message.createdAt)}
            {isMine && !failed && (
              <span className={`msg__status msg__status--${message.status}`} aria-label={message.status}>
                {STATUS_ICON[message.status] || STATUS_ICON.sent}
              </span>
            )}
          </span>

          {message.status !== 'sending' && !failed && (
            <button type="button" className="msg__react" onClick={() => setBarOpen((o) => !o)} aria-label="React to message">
              😊
            </button>
          )}
          {barOpen && (
            <ReactionBar align={isMine ? 'end' : 'start'} onPick={(emoji) => onReact(message, emoji)} onClose={() => setBarOpen(false)} />
          )}
        </div>

        {failed && (
          <div className="msg__failed">
            ⚠️ {message.error === 'timeout' ? 'Not sent' : message.error || 'Not sent'}
            <button type="button" onClick={() => onRetry(message)}>
              Retry
            </button>
          </div>
        )}

        <Reactions reactions={message.reactions} me={me} onToggle={(emoji) => onReact(message, emoji)} />
      </div>
    </div>
  );
}

export default memo(MessageItem);
