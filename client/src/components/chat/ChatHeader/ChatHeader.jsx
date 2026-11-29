import { Link } from 'react-router';
import Avatar from '../../ui/Avatar/Avatar';
import { ChannelTile } from '../../layout/ChannelList/ChannelList';
import './ChatHeader.css';

export default function ChatHeader({ title, subtitle, subtitleTone, channel, peer, peerOnline, members, onLeave }) {
  return (
    <header className="chat-header">
      <Link to="/chat" className="chat-header__back" aria-label="Back to chats">
        ←
      </Link>
      {channel.type === 'channel' ? <ChannelTile name={channel.name} size={38} /> : <Avatar user={peer} size={40} online={peerOnline} />}
      <div className="chat-header__text">
        <h1 className="chat-header__title">{title}</h1>
        <p className={`chat-header__sub${subtitleTone ? ` chat-header__sub--${subtitleTone}` : ''}`}>{subtitle}</p>
      </div>
      {members && members.length > 0 && (
        <div className="chat-header__members" aria-hidden="true">
          {members.slice(0, 4).map((m) => (
            <Avatar key={m.id} user={m} size={28} />
          ))}
        </div>
      )}
      {onLeave && (
        <button type="button" className="chat-header__leave" onClick={onLeave}>
          Leave
        </button>
      )}
    </header>
  );
}
