// Small pure functions that turn reducer state into what the UI shows.

export function channelTitle(channel, state) {
  if (!channel) return '';
  if (channel.type === 'channel') return channel.name;
  const peer = state.users[peerIdOf(channel, state.me)];
  return peer ? peer.name : 'Private chat';
}

export function peerIdOf(channel, me) {
  return channel.type === 'dm' ? channel.members.find((id) => id !== me) || me : null;
}

export const isJoined = (channel, me) => channel.members.includes(me);

const lastActivity = (c) => (c.lastMessage ? new Date(c.lastMessage.createdAt).getTime() : 0);

export function publicChannels(state) {
  return Object.values(state.channels)
    .filter((c) => c.type === 'channel')
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Private chats, most recent first.
export function directChats(state) {
  return Object.values(state.channels)
    .filter((c) => c.type === 'dm')
    .sort((a, b) => lastActivity(b) - lastActivity(a));
}

export function typingNames(state, channelId) {
  const ids = Object.keys(state.typing[channelId] || {}).filter((id) => id !== state.me);
  const names = ids.map((id) => (state.users[id] ? state.users[id].name : 'Someone'));
  if (names.length === 0) return '';
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  return 'Several people are typing…';
}

export const totalUnread = (state) => Object.values(state.channels).reduce((sum, c) => sum + (c.unread || 0), 0);
