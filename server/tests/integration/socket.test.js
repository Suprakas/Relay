const http = require('http');
const request = require('supertest');
const { io: connectClient } = require('socket.io-client');
const db = require('../helpers/db');
const { createApp } = require('../../src/app');
const { initSocket } = require('../../src/socket');
const Channel = require('../../src/models/Channel');
const Message = require('../../src/models/Message');
const EVENTS = require('../../src/socket/events');

let server;
let io;
let url;
const clients = [];

beforeAll(async () => {
  await db.connect();
  const app = createApp();
  server = http.createServer(app);
  io = initSocket(server);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

afterEach(async () => {
  clients.splice(0).forEach((c) => c.close());
  await db.clear();
});

afterAll(async () => {
  io.close();
  await db.disconnect();
});

async function register(name) {
  const res = await request(server)
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@relay.dev`, password: 'Password123' })
    .expect(201);
  return res.body;
}

// Connects and waits until the server has joined the user's rooms.
function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = connectClient(url, { auth: { token }, transports: ['websocket'], reconnection: false });
    clients.push(socket);
    socket.once(EVENTS.SESSION_READY, () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

const next = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
const ask = (socket, event, payload) => socket.timeout(5000).emitWithAck(event, payload);

async function twoPeopleInAChannel() {
  const priya = await register('Priya');
  const rahul = await register('Rahul');
  const channel = await Channel.create({ type: 'channel', name: 'frontend', members: [priya.user.id, rahul.user.id] });
  const a = await connect(priya.token);
  const b = await connect(rahul.token);
  return { priya, rahul, channelId: String(channel._id), a, b };
}

describe('realtime', () => {
  test('rejects a connection without a valid token', async () => {
    await expect(connect('bad-token')).rejects.toThrow('unauthorized');
  });

  test('a message is acknowledged to the sender and broadcast to the room', async () => {
    const { channelId, a, b } = await twoPeopleInAChannel();
    const received = next(b, EVENTS.MESSAGE_NEW);
    const ack = await ask(a, EVENTS.MESSAGE_SEND, { channelId, text: 'Hello team', clientId: 'client-0001' });

    expect(ack.ok).toBe(true);
    expect(ack.data).toMatchObject({ text: 'Hello team', clientId: 'client-0001' });
    expect((await received).id).toBe(ack.data.id);
  });

  test('a resend with the same clientId returns the same message and is not stored twice', async () => {
    const { channelId, a } = await twoPeopleInAChannel();
    const first = await ask(a, EVENTS.MESSAGE_SEND, { channelId, text: 'once', clientId: 'client-0002' });
    const again = await ask(a, EVENTS.MESSAGE_SEND, { channelId, text: 'once', clientId: 'client-0002' });
    expect(again.data.id).toBe(first.data.id);
    expect(await Message.countDocuments({ clientId: 'client-0002' })).toBe(1);
  });

  test('invalid payloads and non-members are refused', async () => {
    const { channelId, a } = await twoPeopleInAChannel();
    expect(await ask(a, EVENTS.MESSAGE_SEND, { channelId, text: '' })).toEqual({ ok: false, error: 'Invalid data' });

    const amit = await register('Amit');
    const c = await connect(amit.token);
    const res = await ask(c, EVENTS.MESSAGE_SEND, { channelId, text: 'sneaky', clientId: 'client-0003' });
    expect(res).toEqual({ ok: false, error: 'You are not in this chat' });
  });

  test('typing indicators reach the other person only', async () => {
    const { priya, channelId, a, b } = await twoPeopleInAChannel();
    const seen = next(b, EVENTS.TYPING_UPDATE);
    const ownEcho = jest.fn();
    a.on(EVENTS.TYPING_UPDATE, ownEcho);
    await ask(a, EVENTS.TYPING_START, { channelId });
    expect(await seen).toEqual({ channelId, userId: priya.user.id, isTyping: true });
    expect(ownEcho).not.toHaveBeenCalled();
  });

  test('presence: online with the first tab, offline after the last tab closes', async () => {
    const priya = await register('Priya');
    const rahul = await register('Rahul');
    const a = await connect(priya.token);

    const online = next(a, EVENTS.PRESENCE_UPDATE);
    const tab1 = await connect(rahul.token);
    expect(await online).toEqual({ userId: rahul.user.id, online: true });

    const tab2 = await connect(rahul.token);
    const offline = jest.fn();
    a.on(EVENTS.PRESENCE_UPDATE, offline);
    tab1.close();
    await new Promise((r) => setTimeout(r, 200));
    expect(offline).not.toHaveBeenCalled(); // still open in tab 2

    const gone = next(a, EVENTS.PRESENCE_UPDATE);
    tab2.close();
    expect(await gone).toMatchObject({ userId: rahul.user.id, online: false });
  });

  test('joining a channel posts a system message and joins every tab', async () => {
    const priya = await register('Priya');
    const rahul = await register('Rahul');
    const channel = await Channel.create({ type: 'channel', name: 'random', members: [priya.user.id] });
    const channelId = String(channel._id);
    const a = await connect(priya.token);
    const b = await connect(rahul.token);

    const notice = next(a, EVENTS.MESSAGE_NEW);
    const res = await ask(b, EVENTS.CHANNEL_JOIN, { channelId });
    expect(res.data.members).toContain(rahul.user.id);
    expect(await notice).toMatchObject({ kind: 'system', text: 'Rahul joined #random' });

    // Joining twice changes nothing and posts nothing.
    await ask(b, EVENTS.CHANNEL_JOIN, { channelId });
    expect(await Message.countDocuments({ kind: 'system' })).toBe(1);
  });

  test('a private chat is created once and only its two members hear it', async () => {
    const priya = await register('Priya');
    const rahul = await register('Rahul');
    const amit = await register('Amit');
    const a = await connect(priya.token);
    const b = await connect(rahul.token);
    const c = await connect(amit.token);

    const dm = await ask(a, EVENTS.DM_OPEN, { userId: rahul.user.id });
    const again = await ask(b, EVENTS.DM_OPEN, { userId: priya.user.id });
    expect(again.data.id).toBe(dm.data.id);

    const outsider = jest.fn();
    c.on(EVENTS.MESSAGE_NEW, outsider);
    const received = next(b, EVENTS.MESSAGE_NEW);
    await ask(a, EVENTS.MESSAGE_SEND, { channelId: dm.data.id, text: 'psst', clientId: 'client-0004' });
    expect((await received).text).toBe('psst');
    await new Promise((r) => setTimeout(r, 100));
    expect(outsider).not.toHaveBeenCalled();
  });

  test('reactions toggle on and off and are broadcast', async () => {
    const { rahul, channelId, a, b } = await twoPeopleInAChannel();
    const sent = await ask(a, EVENTS.MESSAGE_SEND, { channelId, text: 'React to me', clientId: 'client-0005' });

    const update = next(a, EVENTS.REACTION_UPDATED);
    await ask(b, EVENTS.REACTION_TOGGLE, { messageId: sent.data.id, emoji: '👍' });
    expect((await update).reactions).toEqual({ '👍': [rahul.user.id] });

    const off = await ask(b, EVENTS.REACTION_TOGGLE, { messageId: sent.data.id, emoji: '👍' });
    expect(off.data.reactions).toEqual({});
  });
});
