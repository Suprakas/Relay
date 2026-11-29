import { dayLabel, initials, lastSeenLabel } from './format';

test('day labels', () => {
  const now = new Date('2026-11-29T12:00:00');
  expect(dayLabel('2026-11-29T08:00:00', now)).toBe('Today');
  expect(dayLabel('2026-11-28T23:00:00', now)).toBe('Yesterday');
});

test('initials and last seen', () => {
  expect(initials('Suprakash Ballav')).toBe('SB');
  expect(initials('priya')).toBe('P');
  const now = new Date('2026-11-29T12:00:00Z').getTime();
  expect(lastSeenLabel('2026-11-29T11:55:00Z', now)).toBe('last seen 5m ago');
  expect(lastSeenLabel('2026-11-29T09:00:00Z', now)).toBe('last seen 3h ago');
});
