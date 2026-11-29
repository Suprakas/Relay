import Avatar from '../../ui/Avatar/Avatar';
import ChannelList from '../ChannelList/ChannelList';
import DirectMessageList from '../DirectMessageList/DirectMessageList';
import { useChat } from '../../../context/ChatContext';
import { publicChannels, directChats } from '../../../context/selectors';
import './Sidebar.css';

const STATUS = {
  connected: ['Connected', 'ok'],
  connecting: ['Connecting…', 'info'],
  reconnecting: ['Reconnecting…', 'warn'],
  offline: ['Offline', 'danger'],
};

export default function Sidebar({ user, onNewChat, onCreateChannel, onProfile }) {
  const state = useChat();
  const [statusLabel, tone] = STATUS[state.connection];

  return (
    <aside className="sidebar">
      <header className="sidebar__head">
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden="true">
            💬
          </span>
          Relay
        </div>
        <button type="button" className="sidebar__me" onClick={onProfile} aria-label="Your profile">
          <Avatar user={user} size={36} online={state.connection === 'connected'} />
        </button>
      </header>

      <div className={`sidebar__status sidebar__status--${tone}`}>● {statusLabel}</div>

      <nav className="sidebar__scroll" aria-label="Chats">
        <div className="sidebar__section">
          <h2>Channels</h2>
          <button type="button" onClick={onCreateChannel} aria-label="Create a channel" title="Create a channel">
            +
          </button>
        </div>
        <ChannelList channels={publicChannels(state)} me={state.me} users={state.users} />

        <div className="sidebar__section">
          <h2>Direct messages</h2>
          <button type="button" onClick={onNewChat} aria-label="New chat" title="New chat">
            ✎
          </button>
        </div>
        <DirectMessageList chats={directChats(state)} state={state} />
      </nav>

      <button type="button" className="sidebar__fab" onClick={onNewChat} aria-label="New chat">
        ✎
      </button>
    </aside>
  );
}
