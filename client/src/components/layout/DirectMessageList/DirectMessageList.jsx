import { NavLink } from 'react-router';
import Avatar from '../../ui/Avatar/Avatar';
import Badge from '../../ui/Badge/Badge';
import { peerIdOf } from '../../../context/selectors';
import { shortStamp } from '../../../lib/format';

export default function DirectMessageList({ chats, state }) {
  if (chats.length === 0) {
    return <p className="side-empty">No private chats yet. Start one with ✎</p>;
  }
  return (
    <ul className="side-list">
      {chats.map((chat) => {
        const peer = state.users[peerIdOf(chat, state.me)];
        const typing = Object.keys(state.typing[chat.id] || {}).length > 0;
        const last = chat.lastMessage;
        return (
          <li key={chat.id}>
            <NavLink to={`/chat/${chat.id}`} className={({ isActive }) => `side-item${isActive ? ' is-active' : ''}`}>
              <Avatar user={peer} size={34} online={Boolean(peer && state.online[peer.id])} />
              <span className="side-item__body">
                <span className="side-item__top">
                  <span className="side-item__name">{peer ? peer.name : 'Private chat'}</span>
                  {last && <span className="side-item__time">{shortStamp(last.createdAt)}</span>}
                </span>
                <span className={`side-item__preview${typing ? ' side-item__preview--typing' : ''}`}>
                  {typing ? 'typing…' : last ? `${last.senderId === state.me ? '✓✓ ' : ''}${last.text}` : 'Say hi 👋'}
                </span>
              </span>
              <Badge count={chat.unread} />
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
