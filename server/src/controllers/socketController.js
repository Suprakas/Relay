const EVENTS = require('../socket/events');
const schemas = require('../utils/schemas');
const ApiError = require('../utils/ApiError');
const { createRateLimiter } = require('../socket/rateLimit');
const channels = require('./channelController');
const messages = require('./messageController');

const { roomOf, toChannelJSON } = channels;
const userRoom = (userId) => `user:${userId}`;

// Socket events are handled like HTTP requests: validate the payload, run the
// action, and answer through the acknowledgement callback with
// { ok: true, data } or { ok: false, error }.
function registerSocketHandlers(io, socket) {
  const user = socket.data.user;
  const me = String(user._id);
  const sendLimiter = createRateLimiter({ limit: 10, windowMs: 10_000 });

  function on(event, schema, handler) {
    socket.on(event, async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const parsed = schema.safeParse(payload || {});
      if (!parsed.success) return reply({ ok: false, error: 'Invalid data' });
      try {
        return reply({ ok: true, data: await handler(parsed.data) });
      } catch (err) {
        return reply({ ok: false, error: err.status ? err.message : 'Something went wrong' });
      }
    });
  }

  // Only sockets that joined the room may talk about it (no database call needed).
  const inRoom = (channelId) => socket.rooms.has(roomOf(channelId));

  on(EVENTS.MESSAGE_SEND, schemas.sendMessage, async (input) => {
    if (!sendLimiter.allow()) throw new ApiError(429, 'You are sending messages too fast');
    const { message, isNew } = await messages.send(user, input);
    const json = message.toJSONPublic();
    // A resend of an already-saved message is only acknowledged, not broadcast again.
    if (isNew) io.to(roomOf(json.channelId)).emit(EVENTS.MESSAGE_NEW, json);
    socket.to(roomOf(json.channelId)).emit(EVENTS.TYPING_UPDATE, { channelId: json.channelId, userId: me, isTyping: false });
    return json;
  });

  on(EVENTS.REACTION_TOGGLE, schemas.toggleReaction, async (input) => {
    const json = (await messages.toggleReaction(user, input)).toJSONPublic();
    const update = { messageId: json.id, channelId: json.channelId, reactions: json.reactions };
    io.to(roomOf(json.channelId)).emit(EVENTS.REACTION_UPDATED, update);
    return update;
  });

  const typing = (isTyping) => async ({ channelId }) => {
    if (inRoom(channelId)) socket.to(roomOf(channelId)).emit(EVENTS.TYPING_UPDATE, { channelId, userId: me, isTyping });
  };
  on(EVENTS.TYPING_START, schemas.channelRef, typing(true));
  on(EVENTS.TYPING_STOP, schemas.channelRef, typing(false));

  on(EVENTS.CHANNEL_CREATE, schemas.createChannel, async (input) => {
    const channel = await channels.create(user, input);
    const json = toChannelJSON(channel, { unread: 0, lastMessage: null });
    // Every tab of the creator joins the new room.
    io.in(userRoom(me)).socketsJoin(roomOf(json.id));
    io.emit(EVENTS.CHANNEL_UPDATED, json);
    return json;
  });

  on(EVENTS.CHANNEL_JOIN, schemas.channelRef, async ({ channelId }) => {
    const { channel, notice } = await channels.join(user, channelId);
    io.in(userRoom(me)).socketsJoin(roomOf(channelId));
    io.emit(EVENTS.CHANNEL_UPDATED, toChannelJSON(channel));
    if (notice) io.to(roomOf(channelId)).emit(EVENTS.MESSAGE_NEW, notice.toJSONPublic());
    return toChannelJSON(channel);
  });

  on(EVENTS.CHANNEL_LEAVE, schemas.channelRef, async ({ channelId }) => {
    const { channel, notice } = await channels.leave(user, channelId);
    io.to(roomOf(channelId)).emit(EVENTS.MESSAGE_NEW, notice.toJSONPublic());
    io.in(userRoom(me)).socketsLeave(roomOf(channelId));
    io.emit(EVENTS.CHANNEL_UPDATED, toChannelJSON(channel));
    return toChannelJSON(channel);
  });

  on(EVENTS.DM_OPEN, schemas.userRef, async ({ userId }) => {
    const channel = await channels.openDm(user, userId);
    const json = toChannelJSON(channel);
    // Private: only the two people's sockets join, and only they hear about it.
    for (const id of json.members) io.in(userRoom(id)).socketsJoin(roomOf(json.id));
    io.to(json.members.map(userRoom)).emit(EVENTS.CHANNEL_UPDATED, json);
    return json;
  });

  on(EVENTS.CHANNEL_READ, schemas.channelRef, async ({ channelId }) => {
    if (inRoom(channelId)) await channels.markRead(user._id, channelId);
  });
}

module.exports = { registerSocketHandlers, userRoom };
