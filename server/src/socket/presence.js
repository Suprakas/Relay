// Who is online, kept in memory: userId -> set of socket ids.
// A user with two tabs open has two sockets, so closing one tab
// must not mark them offline. They go offline when the set is empty.
// (This works because the API runs as a single server. With several
// servers this map would move to Redis.)
function createPresence() {
  const sockets = new Map();

  return {
    // Returns true when this is the user's first connection (came online).
    add(userId, socketId) {
      const set = sockets.get(userId) || new Set();
      const wasOffline = set.size === 0;
      set.add(socketId);
      sockets.set(userId, set);
      return wasOffline;
    },

    // Returns true when this was the user's last connection (went offline).
    remove(userId, socketId) {
      const set = sockets.get(userId);
      if (!set) return false;
      set.delete(socketId);
      if (set.size > 0) return false;
      sockets.delete(userId);
      return true;
    },

    isOnline(userId) {
      return sockets.has(userId);
    },

    onlineUserIds() {
      return [...sockets.keys()];
    },
  };
}

module.exports = { createPresence };
