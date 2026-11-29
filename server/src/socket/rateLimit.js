// Simple per-socket limit: at most `limit` actions in any `windowMs`.
function createRateLimiter({ limit, windowMs, now = () => Date.now() }) {
  let stamps = [];
  return {
    allow() {
      const t = now();
      stamps = stamps.filter((s) => t - s < windowMs);
      if (stamps.length >= limit) return false;
      stamps.push(t);
      return true;
    },
  };
}

module.exports = { createRateLimiter };
