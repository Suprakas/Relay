const Channel = require('../models/Channel');
const Message = require('../models/Message');
const ApiError = require('../utils/ApiError');

async function assertMember(channelId, userId) {
  const channel = await Channel.findById(channelId);
  if (!channel || !channel.isMember(userId)) throw ApiError.forbidden('You are not in this chat');
  return channel;
}

// Saving is idempotent per (sender, clientId): if the browser resends after a
// timeout or reconnect, it gets back the message that was already saved.
async function send(user, { channelId, text, clientId }) {
  await assertMember(channelId, user._id);
  try {
    const message = await Message.create({ channel: channelId, sender: user._id, text, clientId });
    return { message, isNew: true };
  } catch (err) {
    if (err.code !== 11000) throw err;
    return { message: await Message.findOne({ sender: user._id, clientId }), isNew: false };
  }
}

async function toggleReaction(user, { messageId, emoji }) {
  const message = await Message.findById(messageId);
  if (!message || message.kind !== 'text') throw ApiError.notFound('Message not found');
  await assertMember(message.channel, user._id);

  const reacted = (message.reactions.get(emoji) || []).some((id) => String(id) === String(user._id));
  const path = `reactions.${emoji}`;
  const update = reacted ? { $pull: { [path]: user._id } } : { $addToSet: { [path]: user._id } };
  return Message.findByIdAndUpdate(messageId, update, { returnDocument: 'after' });
}

module.exports = { send, toggleReaction };
