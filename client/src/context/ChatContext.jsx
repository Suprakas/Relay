import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { chatReducer, createInitialState } from './chatReducer';
import { api } from '../lib/api';
import { session } from '../lib/session';
import { storage } from '../lib/storage';
import { createSocket } from '../lib/socket';
import { EVENTS } from '../lib/events';
import { makeClientId } from '../lib/ids';
import { useSocketEvent } from '../hooks/useSocketEvent';
import { useConnection } from '../hooks/useConnection';

// State and actions are separate contexts: a component that only sends
// (like the message box) doesn't re-render every time a message arrives.
const ChatStateContext = createContext(null);
const ChatActionsContext = createContext(null);

const ACK_TIMEOUT = 10000;
const TIMEOUT = 'timeout';

// Emit with an acknowledgement and turn { ok: false } into a thrown error.
async function ask(socket, event, payload) {
  if (!socket.connected) throw new Error('You’re offline. Try again when you’re back online.');
  const res = await socket
    .timeout(ACK_TIMEOUT)
    .emitWithAck(event, payload)
    .catch(() => ({ ok: false, error: 'No reply from the server. Try again.' }));
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function ChatProvider({ me, initialChannels, initialUsers, children }) {
  const [state, dispatch] = useReducer(
    chatReducer,
    { me, channels: initialChannels, users: initialUsers },
    createInitialState
  );
  const [socket] = useState(() => createSocket(() => storage.getToken()));

  // Event handlers and actions read the latest state through this ref.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  useEffect(() => {
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const actions = useMemo(() => {
    async function loadMessages(channelId, { force = false } = {}) {
      const loadState = stateRef.current.loadState[channelId];
      if (!force && (loadState === 'ready' || loadState === 'loading')) return;
      if (loadState !== 'ready') dispatch({ type: 'messages/loading', channelId });
      try {
        const { messages } = await api.get(`/channels/${channelId}/messages`);
        dispatch({ type: 'messages/loaded', channelId, messages });
      } catch {
        if (loadState !== 'ready') dispatch({ type: 'messages/failed', channelId });
      }
    }

    async function deliver(message) {
      // Offline: the message stays "sending" and goes out after reconnecting.
      if (!socket.connected) return;
      try {
        const res = await socket
          .timeout(ACK_TIMEOUT)
          .emitWithAck(EVENTS.MESSAGE_SEND, { channelId: message.channelId, text: message.text, clientId: message.clientId });
        if (res.ok) dispatch({ type: 'message/received', message: res.data });
        else dispatch({ type: 'message/failed', channelId: message.channelId, clientId: message.clientId, error: res.error });
      } catch {
        dispatch({ type: 'message/failed', channelId: message.channelId, clientId: message.clientId, error: TIMEOUT });
      }
    }

    let readTimer = null;
    function markRead(channelId) {
      clearTimeout(readTimer);
      readTimer = setTimeout(() => socket.volatile.emit(EVENTS.CHANNEL_READ, { channelId }), 600);
    }

    return {
      loadMessages,
      markRead,

      openChannel(channelId) {
        dispatch({ type: 'channel/active', channelId });
        const channel = channelId && stateRef.current.channels[channelId];
        // Public channels you haven't joined can't be read yet (the page shows "Join").
        if (channel && channel.members.includes(stateRef.current.me)) {
          loadMessages(channelId);
          markRead(channelId);
        }
      },

      sendMessage(channelId, text) {
        const clientId = makeClientId();
        const message = {
          id: `local-${clientId}`,
          clientId,
          channelId,
          senderId: stateRef.current.me,
          kind: 'text',
          text,
          reactions: {},
          createdAt: new Date().toISOString(),
          status: 'sending',
        };
        dispatch({ type: 'message/pending', message });
        deliver(message);
      },

      retryMessage(message) {
        dispatch({ type: 'message/retrying', channelId: message.channelId, clientId: message.clientId });
        deliver(message);
      },

      // After (re)connecting: refresh the sidebar, reload the open chat and
      // send anything that was waiting. The server already rejoined our rooms.
      async resync() {
        const current = stateRef.current;
        api
          .get('/channels')
          .then(({ channels }) => dispatch({ type: 'channels/set', channels }))
          .catch(() => {});
        if (current.activeChannelId) loadMessages(current.activeChannelId, { force: true });
        for (const list of Object.values(current.messages)) {
          for (const m of list) {
            if (m.status === 'sending' || (m.status === 'failed' && m.error === TIMEOUT)) deliver(m);
          }
        }
      },

      async toggleReaction(message, emoji) {
        const update = await ask(socket, EVENTS.REACTION_TOGGLE, { messageId: message.id, emoji });
        dispatch({ type: 'reaction/updated', ...update });
      },

      // Typing events are "volatile": if we're offline they're dropped, not queued.
      startTyping: (channelId) => socket.volatile.emit(EVENTS.TYPING_START, { channelId }),
      stopTyping: (channelId) => socket.volatile.emit(EVENTS.TYPING_STOP, { channelId }),

      async createChannel(input) {
        const channel = await ask(socket, EVENTS.CHANNEL_CREATE, input);
        dispatch({ type: 'channel/upsert', channel });
        return channel;
      },

      async joinChannel(channelId) {
        const channel = await ask(socket, EVENTS.CHANNEL_JOIN, { channelId });
        dispatch({ type: 'channel/upsert', channel });
        loadMessages(channelId, { force: true });
        return channel;
      },

      async leaveChannel(channelId) {
        const channel = await ask(socket, EVENTS.CHANNEL_LEAVE, { channelId });
        dispatch({ type: 'channel/upsert', channel });
        return channel;
      },

      async openDm(userId) {
        const channel = await ask(socket, EVENTS.DM_OPEN, { userId });
        dispatch({ type: 'channel/upsert', channel });
        return channel;
      },

      updateUser: (user) => dispatch({ type: 'user/upsert', user }),
    };
  }, [socket]);

  /* ---------- socket -> reducer ---------- */

  useConnection(socket, {
    onStatus: (status) => dispatch({ type: 'connection/status', status }),
    onUnauthorized: () => session.signOut(),
  });

  useSocketEvent(socket, EVENTS.SESSION_READY, () => {
    dispatch({ type: 'connection/status', status: 'connected' });
    actions.resync();
  });

  useSocketEvent(socket, EVENTS.MESSAGE_NEW, (message) => {
    dispatch({ type: 'message/received', message });
    const { activeChannelId } = stateRef.current;
    if (message.channelId === activeChannelId && message.senderId !== me && document.visibilityState === 'visible') {
      actions.markRead(message.channelId);
    }
  });

  useSocketEvent(socket, EVENTS.REACTION_UPDATED, (update) => dispatch({ type: 'reaction/updated', ...update }));

  useSocketEvent(socket, EVENTS.TYPING_UPDATE, (update) => dispatch({ type: 'typing/update', ...update, now: Date.now() }));

  useSocketEvent(socket, EVENTS.PRESENCE_STATE, ({ online }) => dispatch({ type: 'presence/state', online }));

  useSocketEvent(socket, EVENTS.PRESENCE_UPDATE, (update) => {
    dispatch({ type: 'presence/update', ...update });
    // Someone who just signed up: fetch the people list so we know their name.
    if (!stateRef.current.users[update.userId]) {
      api
        .get('/users')
        .then(({ users }) => dispatch({ type: 'users/set', users }))
        .catch(() => {});
    }
  });

  useSocketEvent(socket, EVENTS.CHANNEL_UPDATED, (channel) => dispatch({ type: 'channel/upsert', channel }));

  // Clears typing dots whose "stopped" event never arrived.
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'typing/prune', now: Date.now() }), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <ChatActionsContext.Provider value={actions}>
      <ChatStateContext.Provider value={state}>{children}</ChatStateContext.Provider>
    </ChatActionsContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatStateContext);
  if (!ctx) throw new Error('useChat must be used inside <ChatProvider>');
  return ctx;
}

export function useChatActions() {
  const ctx = useContext(ChatActionsContext);
  if (!ctx) throw new Error('useChatActions must be used inside <ChatProvider>');
  return ctx;
}
