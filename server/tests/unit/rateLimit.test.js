const { createRateLimiter } = require('../../src/socket/rateLimit');

test('allows up to the limit inside the window, then recovers', () => {
  let now = 0;
  const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: () => now });
  expect([limiter.allow(), limiter.allow(), limiter.allow()]).toEqual([true, true, true]);
  expect(limiter.allow()).toBe(false);
  now = 1001;
  expect(limiter.allow()).toBe(true);
});
