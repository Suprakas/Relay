const schemas = require('../../src/utils/schemas');

describe('validation schemas', () => {
  test('register trims and lowercases the email and checks the password', () => {
    const ok = schemas.register.safeParse({ name: 'Priya', email: '  PRIYA@Relay.dev ', password: 'longenough' });
    expect(ok.success).toBe(true);
    expect(ok.data.email).toBe('priya@relay.dev');
    expect(schemas.register.safeParse({ name: 'P', email: 'x', password: 'short' }).success).toBe(false);
  });

  test('channel names become lowercase slugs', () => {
    expect(schemas.createChannel.parse({ name: 'Design-Review' }).name).toBe('design-review');
    expect(schemas.createChannel.safeParse({ name: 'has space' }).success).toBe(false);
  });

  test('messages need text, a channel id and a client id', () => {
    const base = { channelId: 'a'.repeat(24), clientId: 'abcdefgh-1234' };
    expect(schemas.sendMessage.safeParse({ ...base, text: 'hi' }).success).toBe(true);
    expect(schemas.sendMessage.safeParse({ ...base, text: '   ' }).success).toBe(false);
    expect(schemas.sendMessage.safeParse({ ...base, text: 'x'.repeat(2001) }).success).toBe(false);
  });

  test('only the six reaction emojis are accepted', () => {
    const messageId = 'b'.repeat(24);
    expect(schemas.toggleReaction.safeParse({ messageId, emoji: '👍' }).success).toBe(true);
    expect(schemas.toggleReaction.safeParse({ messageId, emoji: '💩' }).success).toBe(false);
  });
});
