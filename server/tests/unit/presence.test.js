const { createPresence } = require('../../src/socket/presence');

describe('presence', () => {
  test('a user comes online with the first tab and goes offline with the last', () => {
    const presence = createPresence();
    expect(presence.add('u1', 'tab-a')).toBe(true);
    expect(presence.add('u1', 'tab-b')).toBe(false);
    expect(presence.remove('u1', 'tab-a')).toBe(false);
    expect(presence.isOnline('u1')).toBe(true);
    expect(presence.remove('u1', 'tab-b')).toBe(true);
    expect(presence.isOnline('u1')).toBe(false);
  });

  test('lists online users and ignores unknown disconnects', () => {
    const presence = createPresence();
    presence.add('u1', 's1');
    presence.add('u2', 's2');
    expect(presence.onlineUserIds().sort()).toEqual(['u1', 'u2']);
    expect(presence.remove('nobody', 's9')).toBe(false);
  });
});
