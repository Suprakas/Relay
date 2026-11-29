const { Server } = require('socket.io');
const env = require('../config/env');
const User = require('../models/User');
const Channel = require('../models/Channel');
const EVENTS = require('./events');
const { createPresence } = require('./presence');
const { readToken } = require('../utils/token');
const { registerSocketHandlers, userRoom } = require('../controllers/socketController');
const { roomOf } = require('../controllers/channelController');

function initSocket(httpServer) {
  const io = new Server(httpServer, { cors: { origin: env.clientOrigins } });
  const presence = createPresence();

  // Every connection must carry a valid JWT. Runs again on each reconnect.
  io.use(async (socket, next) => {
    const userId = readToken(socket.handshake.auth && socket.handshake.auth.token);
    const user = userId ? await User.findById(userId).catch(() => null) : null;
    if (!user) return next(new Error('unauthorized'));
    socket.data.user = user;
    return next();
  });

  io.on('connection', async (socket) => {
    const me = String(socket.data.user._id);
    registerSocketHandlers(io, socket);

    // A user's own room reaches all their tabs at once.
    socket.join(userRoom(me));

    // Join every chat the user belongs to. This also runs after a reconnect,
    // so rooms are restored without the client asking.
    try {
      const memberships = await Channel.find({ members: me }).select('_id');
      socket.join(memberships.map((c) => roomOf(c._id)));
    } catch (err) {
      console.error('Could not load rooms for socket', err.message);
      socket.disconnect(true); // the client reconnects and tries again
      return;
    }
    if (!socket.connected) return; // closed while we were loading
    const cameOnline = presence.add(me, socket.id);
    socket.emit(EVENTS.PRESENCE_STATE, { online: presence.onlineUserIds() });
    if (cameOnline) socket.broadcast.emit(EVENTS.PRESENCE_UPDATE, { userId: me, online: true });

    // Rooms are joined: from here the client can reload what it missed without gaps.
    socket.emit(EVENTS.SESSION_READY);

    socket.on('disconnect', async () => {
      if (!presence.remove(me, socket.id)) return;
      const lastSeen = new Date();
      await User.updateOne({ _id: me }, { lastSeen }).catch(() => {});
      io.emit(EVENTS.PRESENCE_UPDATE, { userId: me, online: false, lastSeen });
    });
  });

  return io;
}

module.exports = { initSocket };
