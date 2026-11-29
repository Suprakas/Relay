import { NavLink } from 'react-router';
import Badge from '../../ui/Badge/Badge';
import { isJoined } from '../../../context/selectors';
import { shortStamp } from '../../../lib/format';

const TILE_COLORS = ['#7c3aed', '#0ea5e9', '#f97316', '#10b981', '#ec4899', '#eab308'];

// Same name, same colour, on every device.
export function channelColor(name = '') {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TILE_COLORS[hash % TILE_COLORS.length];
}

export function ChannelTile({ name, size = 32 }) {
  return (
    <span className="tile" style={{ background: channelColor(name), width: size, height: size }} aria-hidden="true">
      #
    </span>
  );
}

export default function ChannelList({ channels, me, users }) {
  return (
    <ul className="side-list">
      {channels.map((channel) => {
        const joined = isJoined(channel, me);
        const last = channel.lastMessage;
        const sender = last && last.kind === 'text' && users[last.senderId];
        return (
          <li key={channel.id}>
            <NavLink to={`/chat/${channel.id}`} className={({ isActive }) => `side-item${isActive ? ' is-active' : ''}`}>
              <ChannelTile name={channel.name} />
              <span className="side-item__body">
                <span className="side-item__top">
                  <span className="side-item__name">{channel.name}</span>
                  {last && <span className="side-item__time">{shortStamp(last.createdAt)}</span>}
                </span>
                <span className="side-item__preview">
                  {!joined ? 'Tap to join' : last ? `${sender ? `${sender.id === me ? 'You' : sender.name}: ` : ''}${last.text}` : channel.description || 'No messages yet'}
                </span>
              </span>
              <Badge count={channel.unread} />
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
