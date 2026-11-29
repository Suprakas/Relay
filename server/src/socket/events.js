// One list of event names, so a typo can't silently create a new event.
// The client keeps the same list in client/src/lib/events.js.
module.exports = Object.freeze({
  // client -> server (all reply through an acknowledgement callback)
  MESSAGE_SEND: 'message:send',
  REACTION_TOGGLE: 'reaction:toggle',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  CHANNEL_CREATE: 'channel:create',
  CHANNEL_JOIN: 'channel:join',
  CHANNEL_LEAVE: 'channel:leave',
  CHANNEL_READ: 'channel:read',
  DM_OPEN: 'dm:open',

  // server -> client
  SESSION_READY: 'session:ready',
  MESSAGE_NEW: 'message:new',
  REACTION_UPDATED: 'reaction:updated',
  TYPING_UPDATE: 'typing:update',
  PRESENCE_STATE: 'presence:state',
  PRESENCE_UPDATE: 'presence:update',
  CHANNEL_UPDATED: 'channel:updated',
});
