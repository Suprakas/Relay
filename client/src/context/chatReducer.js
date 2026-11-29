/**
 * All chat state changes in one place. Socket events and user actions both
 * become actions here, so the UI is a pure function of this state.
 */

export const TYPING_TTL = 6000;

export function createInitialState({ me, channels = [], users = [] }) {
  return {
    me,
    channels: Object.fromEntries(channels.map((c) => [c.id, c])),
    users: Object.fromEntries(users.map((u) => [u.id, u])),
    online: {},
    messages: {}, // channelId -> messages, oldest first
    loadState: {}, // channelId -> 'loading' | 'ready' | 'error'
    typing: {}, // channelId -> { userId: expiresAt }
    activeChannelId: null,
    connection: 'connecting', // 'connecting' | 'connected' | 'reconnecting' | 'offline'
  };
}

// Same message if the server id matches, or if it's my pending copy (same clientId).
const isSame = (a, b) => a.id === b.id || (a.clientId && b.clientId && a.clientId === b.clientId && a.senderId === b.senderId);

function upsertMessage(list = [], message) {
  const index = list.findIndex((m) => isSame(m, message));
  if (index === -1) {
    const next = [...list, message];
    // Usually already last; sort only when something arrives out of order.
    if (list.length && new Date(message.createdAt) < new Date(list[list.length - 1].createdAt)) {
      next.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
    return { list: next, isNew: true };
  }
  const next = [...list];
  next[index] = { ...list[index], ...message };
  return { list: next, isNew: false };
}

function mergeChannel(existing, incoming) {
  return { unread: 0, lastMessage: null, ...existing, ...incoming };
}

export function chatReducer(state, action) {
  switch (action.type) {
    case 'channels/set': {
      // After a reconnect: server counts win, but keep what's open at 0 unread.
      const channels = {};
      for (const c of action.channels) {
        channels[c.id] = c.id === state.activeChannelId ? { ...c, unread: 0 } : c;
      }
      return { ...state, channels };
    }

    case 'channel/upsert': {
      const current = state.channels[action.channel.id];
      return { ...state, channels: { ...state.channels, [action.channel.id]: mergeChannel(current, action.channel) } };
    }

    case 'channel/active': {
      const id = action.channelId;
      const channel = id && state.channels[id];
      return {
        ...state,
        activeChannelId: id,
        channels: channel ? { ...state.channels, [id]: { ...channel, unread: 0 } } : state.channels,
      };
    }

    case 'messages/loading':
      return { ...state, loadState: { ...state.loadState, [action.channelId]: 'loading' } };

    case 'messages/failed':
      return { ...state, loadState: { ...state.loadState, [action.channelId]: 'error' } };

    case 'messages/loaded': {
      // Merge rather than replace: keeps my messages that are still sending.
      let list = state.messages[action.channelId] || [];
      for (const m of action.messages) list = upsertMessage(list, { ...m, status: 'sent' }).list;
      return {
        ...state,
        messages: { ...state.messages, [action.channelId]: list },
        loadState: { ...state.loadState, [action.channelId]: 'ready' },
      };
    }

    case 'message/pending':
    case 'message/received': {
      const message = action.type === 'message/pending' ? action.message : { ...action.message, status: 'sent' };
      const { channelId } = message;
      const channel = state.channels[channelId];
      const loaded = state.loadState[channelId] === 'ready' || action.type === 'message/pending';

      let messages = state.messages;
      let isNew;
      if (loaded) {
        const result = upsertMessage(state.messages[channelId], message);
        messages = { ...state.messages, [channelId]: result.list };
        isNew = result.isNew;
      } else {
        // History not loaded yet: the last message is enough to spot a repeat delivery.
        isNew = !(channel && channel.lastMessage && isSame(channel.lastMessage, message));
      }

      const fromSomeoneElse = message.senderId !== state.me;
      const countsAsUnread = isNew && fromSomeoneElse && channelId !== state.activeChannelId;
      const channels = channel
        ? {
            ...state.channels,
            [channelId]: {
              ...channel,
              lastMessage: message,
              unread: (channel.unread || 0) + (countsAsUnread ? 1 : 0),
            },
          }
        : state.channels;

      // A message from someone means they stopped typing.
      let typing = state.typing;
      if (fromSomeoneElse && typing[channelId] && typing[channelId][message.senderId]) {
        const { [message.senderId]: _gone, ...rest } = typing[channelId];
        typing = { ...typing, [channelId]: rest };
      }

      return { ...state, messages, channels, typing };
    }

    case 'message/failed': {
      const list = (state.messages[action.channelId] || []).map((m) =>
        m.clientId === action.clientId && m.status !== 'sent' ? { ...m, status: 'failed', error: action.error } : m
      );
      return { ...state, messages: { ...state.messages, [action.channelId]: list } };
    }

    case 'message/retrying': {
      const list = (state.messages[action.channelId] || []).map((m) =>
        m.clientId === action.clientId ? { ...m, status: 'sending', error: undefined } : m
      );
      return { ...state, messages: { ...state.messages, [action.channelId]: list } };
    }

    case 'reaction/updated': {
      const list = state.messages[action.channelId];
      if (!list) return state;
      return {
        ...state,
        messages: {
          ...state.messages,
          [action.channelId]: list.map((m) => (m.id === action.messageId ? { ...m, reactions: action.reactions } : m)),
        },
      };
    }

    case 'presence/state':
      return { ...state, online: Object.fromEntries(action.online.map((id) => [id, true])) };

    case 'presence/update': {
      const online = { ...state.online };
      if (action.online) online[action.userId] = true;
      else delete online[action.userId];
      const user = state.users[action.userId];
      const users =
        user && action.lastSeen ? { ...state.users, [action.userId]: { ...user, lastSeen: action.lastSeen } } : state.users;
      return { ...state, online, users };
    }

    case 'users/set':
      return { ...state, users: Object.fromEntries(action.users.map((u) => [u.id, u])) };

    case 'user/upsert':
      return { ...state, users: { ...state.users, [action.user.id]: { ...state.users[action.user.id], ...action.user } } };

    case 'typing/update': {
      const current = { ...(state.typing[action.channelId] || {}) };
      if (action.isTyping) current[action.userId] = action.now + TYPING_TTL;
      else delete current[action.userId];
      return { ...state, typing: { ...state.typing, [action.channelId]: current } };
    }

    case 'typing/prune': {
      // Safety net: if a "stopped typing" event is lost, the dots still disappear.
      let changed = false;
      const typing = {};
      for (const [channelId, people] of Object.entries(state.typing)) {
        typing[channelId] = {};
        for (const [userId, expiresAt] of Object.entries(people)) {
          if (expiresAt > action.now) typing[channelId][userId] = expiresAt;
          else changed = true;
        }
      }
      return changed ? { ...state, typing } : state;
    }

    case 'connection/status':
      return state.connection === action.status ? state : { ...state, connection: action.status };

    default:
      throw new Error(`Unknown chat action: ${action.type}`);
  }
}
