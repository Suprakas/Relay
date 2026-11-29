import { Fragment, useRef } from 'react';
import MessageItem from '../MessageItem/MessageItem';
import SystemMessage from '../SystemMessage/SystemMessage';
import DaySeparator from '../DaySeparator/DaySeparator';
import { useAutoScroll } from '../../../hooks/useAutoScroll';
import { dayLabel, sameDay } from '../../../lib/format';
import './MessageList.css';

const GROUP_GAP = 5 * 60 * 1000;

// A message starts a new group (name + avatar) when the sender changes,
// a day passes, or more than 5 minutes went by.
function startsGroup(message, previous) {
  if (!previous || previous.kind === 'system' || message.kind === 'system') return true;
  if (previous.senderId !== message.senderId) return true;
  if (!sameDay(previous.createdAt, message.createdAt)) return true;
  return new Date(message.createdAt) - new Date(previous.createdAt) > GROUP_GAP;
}

export default function MessageList({ channelId, messages, status, users, me, onReact, onRetry, onReload }) {
  const listRef = useRef(null);
  const last = messages[messages.length - 1];
  const { onScroll, hasNew, scrollToBottom } = useAutoScroll(listRef, {
    count: messages.length,
    resetKey: `${channelId}:${status}`,
    lastIsMine: Boolean(last && last.senderId === me && last.kind === 'text'),
  });

  if (status === 'loading' && messages.length === 0) {
    return (
      <div className="messages messages--skeleton" aria-busy="true">
        {[60, 40, 75, 50].map((w, i) => (
          <div key={i} className={`skeleton${i % 2 ? ' skeleton--mine' : ''}`} style={{ width: `${w}%` }} />
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="messages messages--center">
        <p>Couldn’t load messages.</p>
        <button type="button" className="messages__retry" onClick={onReload}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="messages-wrap">
      <div className="messages" ref={listRef} onScroll={onScroll}>
        {messages.length === 0 && <p className="messages__hello">No messages yet. Say hi 👋</p>}
        {messages.map((message, i) => {
          const previous = messages[i - 1];
          const newDay = !previous || !sameDay(previous.createdAt, message.createdAt);
          return (
            <Fragment key={message.clientId || message.id}>
              {newDay && <DaySeparator label={dayLabel(message.createdAt)} />}
              {message.kind === 'system' ? (
                <SystemMessage text={message.text} />
              ) : (
                <MessageItem
                  message={message}
                  sender={users[message.senderId]}
                  isMine={message.senderId === me}
                  showHeader={startsGroup(message, previous)}
                  me={me}
                  onReact={onReact}
                  onRetry={onRetry}
                />
              )}
            </Fragment>
          );
        })}
      </div>
      {hasNew && (
        <button type="button" className="messages__new" onClick={() => scrollToBottom('smooth')}>
          New messages ↓
        </button>
      )}
    </div>
  );
}
