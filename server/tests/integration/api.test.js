const request = require('supertest');
const db = require('../helpers/db');
const { createApp } = require('../../src/app');
const Channel = require('../../src/models/Channel');
const Message = require('../../src/models/Message');

const app = createApp();
const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

async function register(name, email) {
  const res = await api().post('/api/auth/register').send({ name, email, password: 'Password123' }).expect(201);
  return res.body;
}

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

describe('auth', () => {
  test('register, log in and read the current user', async () => {
    const { token, user } = await register('Priya', 'Priya@Relay.dev');
    expect(user).toMatchObject({ name: 'Priya', email: 'priya@relay.dev', theme: 'aurora' });
    expect(user).not.toHaveProperty('passwordHash');

    const login = await api().post('/api/auth/login').send({ email: 'priya@relay.dev', password: 'Password123' }).expect(200);
    expect(login.body.token).toBeTruthy();

    const me = await api().get('/api/auth/me').set(auth(token)).expect(200);
    expect(me.body.user.email).toBe('priya@relay.dev');
  });

  test('field errors, duplicate email and a wrong password', async () => {
    const bad = await api().post('/api/auth/register').send({ name: 'P', email: 'nope', password: '123' }).expect(400);
    expect(Object.keys(bad.body.details).sort()).toEqual(['email', 'name', 'password']);

    await register('Priya', 'priya@relay.dev');
    const dup = await api().post('/api/auth/register').send({ name: 'Priya', email: 'priya@relay.dev', password: 'Password123' }).expect(409);
    expect(dup.body.details.email).toMatch(/already registered/);

    const wrong = await api().post('/api/auth/login').send({ email: 'priya@relay.dev', password: 'WrongPass1' }).expect(401);
    expect(wrong.body.message).toBe('Email or password is incorrect');
  });

  test('protected routes need a valid token', async () => {
    await api().get('/api/channels').expect(401);
    await api().get('/api/channels').set(auth('garbage')).expect(401);
  });
});

describe('channels, messages and profile', () => {
  test('lists public channels and my DMs with unread counts and history', async () => {
    const priya = await register('Priya', 'priya@relay.dev');
    const rahul = await register('Rahul', 'rahul@relay.dev');
    const amit = await register('Amit', 'amit@relay.dev');

    const general = await Channel.create({ type: 'channel', name: 'general', members: [priya.user.id, rahul.user.id] });
    await Channel.create({ type: 'dm', dmKey: Channel.dmKeyFor(rahul.user.id, amit.user.id), members: [rahul.user.id, amit.user.id] });
    await Message.create({ channel: general._id, sender: rahul.user.id, text: 'hello' });
    await Message.create({ channel: general._id, sender: priya.user.id, text: 'my own message' });

    const res = await api().get('/api/channels').set(auth(priya.token)).expect(200);
    // Priya sees the public channel but not Rahul and Amit's private chat.
    expect(res.body.channels).toHaveLength(1);
    expect(res.body.channels[0]).toMatchObject({ name: 'general', unread: 1, lastMessage: { text: 'my own message' } });

    const history = await api().get(`/api/channels/${general._id}/messages`).set(auth(priya.token)).expect(200);
    expect(history.body.messages.map((m) => m.text)).toEqual(['hello', 'my own message']);

    await api().get(`/api/channels/${general._id}/messages`).set(auth(amit.token)).expect(403);
  });

  test('users list and profile update', async () => {
    const priya = await register('Priya', 'priya@relay.dev');
    await register('Rahul', 'rahul@relay.dev');
    const list = await api().get('/api/users').set(auth(priya.token)).expect(200);
    expect(list.body.users.map((u) => u.name)).toEqual(['Priya', 'Rahul']);
    expect(list.body.users[0]).not.toHaveProperty('email');

    const updated = await api().patch('/api/users/me').set(auth(priya.token)).send({ theme: 'ocean', color: 'amber' }).expect(200);
    expect(updated.body.user).toMatchObject({ theme: 'ocean', color: 'amber' });
    await api().patch('/api/users/me').set(auth(priya.token)).send({ theme: 'neon' }).expect(400);
  });
});
