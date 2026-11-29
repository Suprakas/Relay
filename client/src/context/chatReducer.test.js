import { chatReducer, createInitialState, TYPING_TTL } from './chatReducer';

const me = 'me';
const channel = { id: 'c1', type: 'channel', name: 'frontend', members: ['me', 'priya'], unread: 0, lastMessage: null };
const other = { id: 'c2', type: 'channel', name: 'random', members: ['me', 'priya'], unread: 0, lastMessage: null };

function setup() {
  let state = createInitialState({ me, channels: [channel, other], users: [{ id: 'priya', name: 'Priya' }] });
  state = chatReducer(state, { type: 'messages/loaded', channelId: 'c1', messages: [] });
  return chatReducer(state, { type: 'channel/active', channelId: 'c1' });
}

const msg = (over) => ({ id: 'm1', channelId: 'c1', senderId: 'priya', kind: 'text', text: 'hi', reactions: {}, createdAt: '2026-11-29T10:00:00.000Z', ...over });

describe('chatReducer', () => {
  test('my pending message is replaced by the server copy, never duplicated', () => {
    let state = setup();
    const pending = msg({ id: 'local-x', clientId: 'x', senderId: me, status: 'sending' });
    state = chatReducer(state, { type: 'message/pending', message: pending });
    // The ack and the broadcast both arrive with the server id:
    const saved = msg({ id: 'server-1', clientId: 'x', senderId: me });
    state = chatReducer(state, { type: 'message/received', message: saved });
    state = chatReducer(state, { type: 'message/received', message: saved });

    expect(state.messages.c1).toHaveLength(1);
    expect(state.messages.c1[0]).toMatchObject({ id: 'server-1', status: 'sent' });
  });

  test('a message in another chat counts as unread; the open chat and my own do not', () => {
    let state = setup();
    state = chatReducer(state, { type: 'message/received', message: msg({ id: 'a', channelId: 'c2' }) });
    state = chatReducer(state, { type: 'message/received', message: msg({ id: 'a', channelId: 'c2' }) });
    state = chatReducer(state, { type: 'message/received', message: msg({ id: 'b', channelId: 'c1' }) });
    state = chatReducer(state, { type: 'message/received', message: msg({ id: 'c', channelId: 'c2', senderId: me }) });

    expect(state.channels.c2.unread).toBe(1);
    expect(state.channels.c1.unread).toBe(0);
    expect(state.channels.c2.lastMessage.id).toBe('c');

    state = chatReducer(state, { type: 'channel/active', channelId: 'c2' });
    expect(state.channels.c2.unread).toBe(0);
  });

  test('a failed message can be retried', () => {
    let state = setup();
    state = chatReducer(state, { type: 'message/pending', message: msg({ id: 'local-y', clientId: 'y', senderId: me, status: 'sending' }) });
    state = chatReducer(state, { type: 'message/failed', channelId: 'c1', clientId: 'y', error: 'timeout' });
    expect(state.messages.c1[0]).toMatchObject({ status: 'failed', error: 'timeout' });
    state = chatReducer(state, { type: 'message/retrying', channelId: 'c1', clientId: 'y' });
    expect(state.messages.c1[0].status).toBe('sending');
  });

  test('typing expires on its own and stops when that person sends', () => {
    let state = setup();
    state = chatReducer(state, { type: 'typing/update', channelId: 'c1', userId: 'priya', isTyping: true, now: 1000 });
    expect(state.typing.c1.priya).toBe(1000 + TYPING_TTL);

    expect(chatReducer(state, { type: 'typing/prune', now: 1000 + TYPING_TTL + 1 }).typing.c1).toEqual({});
    expect(chatReducer(state, { type: 'message/received', message: msg() }).typing.c1).toEqual({});
  });

  test('reactions, presence and reloaded history merge into place', () => {
    let state = setup();
    state = chatReducer(state, { type: 'message/received', message: msg() });
    state = chatReducer(state, { type: 'reaction/updated', channelId: 'c1', messageId: 'm1', reactions: { '👍': ['me'] } });
    expect(state.messages.c1[0].reactions).toEqual({ '👍': ['me'] });

    state = chatReducer(state, { type: 'presence/state', online: ['priya'] });
    expect(state.online).toEqual({ priya: true });
    state = chatReducer(state, { type: 'presence/update', userId: 'priya', online: false, lastSeen: 'later' });
    expect(state.online).toEqual({});
    expect(state.users.priya.lastSeen).toBe('later');

    // After a reconnect the history is reloaded: no duplicates, new ones added in order.
    state = chatReducer(state, {
      type: 'messages/loaded',
      channelId: 'c1',
      messages: [msg(), msg({ id: 'm0', createdAt: '2026-11-29T09:00:00.000Z' })],
    });
    expect(state.messages.c1.map((m) => m.id)).toEqual(['m0', 'm1']);
  });
});
