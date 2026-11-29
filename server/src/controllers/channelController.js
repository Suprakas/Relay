const Channel = require('../models/Channel');
const Message = require('../models/Message');
const Read = require('../models/Read');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const roomOf = (channelId) => `channel:${channelId}`;

function toChannelJSON(channel, extra = {}) {
  return {
    id: String(channel._id),
    type: channel.type,
    name: channel.name || null,
    description: channel.description || '',
    members: channel.members.map(String),
    ...extra,
  };
}

async function withSummary(channel, userId) {
  if (!channel.isMember(userId)) return toChannelJSON(channel, { unread: 0, lastMessage: null });
  const read = await Read.findOne({ user: userId, channel: channel._id });
  const since = read ? read.lastReadAt : new Date(0);
  const [unread, last] = await Promise.all([
    Message.countDocuments({ channel: channel._id, createdAt: { $gt: since }, sender: { $ne: userId } }),
    Message.findOne({ channel: channel._id }).sort({ createdAt: -1 }),
  ]);
  return toChannelJSON(channel, { unread, lastMessage: last ? last.toJSONPublic() : null });
}

async function findForMember(channelId, userId) {
  const channel = /^[a-f\d]{24}$/i.test(String(channelId)) ? await Channel.findById(channelId) : null;
  // A private chat you're not in is reported as missing, not forbidden.
  if (!channel || (channel.type === 'dm' && !channel.isMember(userId))) throw ApiError.notFound('Chat not found');
  if (!channel.isMember(userId)) throw ApiError.forbidden('Join the channel to read it');
  return channel;
}

/* ---------- REST ---------- */

// GET /api/channels: every public channel plus the user's private chats.
async function list(req, res) {
  const channels = await Channel.find({ $or: [{ type: 'channel' }, { type: 'dm', members: req.user._id }] }).sort({
    createdAt: 1,
  });
  res.json({ channels: await Promise.all(channels.map((c) => withSummary(c, req.user._id))) });
}

// GET /api/channels/:id/messages: the latest messages, oldest first.
async function messages(req, res) {
  const channel = await findForMember(req.params.id, req.user._id);
  const items = await Message.find({ channel: channel._id }).sort({ createdAt: -1 }).limit(env.messageHistoryLimit);
  res.json({ messages: items.reverse().map((m) => m.toJSONPublic()) });
}

/* ---------- used by the socket controller ---------- */

async function create(user, { name, description }) {
  if (await Channel.exists({ type: 'channel', name })) throw ApiError.conflict('That channel name is taken');
  return Channel.create({ type: 'channel', name, description, members: [user._id], createdBy: user._id });
}

// The member filter makes join and leave safe to repeat: only the first call
// changes anything, so a double click can't post "joined" twice.
async function join(user, channelId) {
  const channel = await Channel.findOneAndUpdate(
    { _id: channelId, type: 'channel', members: { $ne: user._id } },
    { $addToSet: { members: user._id } },
    { returnDocument: 'after' }
  );
  if (!channel) {
    const existing = await Channel.findOne({ _id: channelId, type: 'channel' });
    if (!existing) throw ApiError.notFound('Channel not found');
    return { channel: existing, notice: null };
  }
  const notice = await Message.create({ channel: channel._id, sender: user._id, kind: 'system', text: `${user.name} joined #${channel.name}` });
  return { channel, notice };
}

async function leave(user, channelId) {
  const channel = await Channel.findOneAndUpdate(
    { _id: channelId, type: 'channel', members: user._id },
    { $pull: { members: user._id } },
    { returnDocument: 'after' }
  );
  if (!channel) throw ApiError.notFound('You are not in this channel');
  const notice = await Message.create({ channel: channel._id, sender: user._id, kind: 'system', text: `${user.name} left #${channel.name}` });
  return { channel, notice };
}

async function openDm(user, peerId) {
  if (String(peerId) === String(user._id)) throw ApiError.badRequest('You cannot message yourself');
  if (!(await User.exists({ _id: peerId }))) throw ApiError.notFound('User not found');
  const dmKey = Channel.dmKeyFor(user._id, peerId);
  const existing = await Channel.findOne({ type: 'dm', dmKey });
  if (existing) return existing;
  try {
    return await Channel.create({ type: 'dm', dmKey, members: [user._id, peerId], createdBy: user._id });
  } catch (err) {
    // Both people opened the chat at the same moment: use the one that won.
    if (err.code === 11000) return Channel.findOne({ type: 'dm', dmKey });
    throw err;
  }
}

function markRead(userId, channelId) {
  return Read.updateOne({ user: userId, channel: channelId }, { $set: { lastReadAt: new Date() } }, { upsert: true });
}

module.exports = { roomOf, toChannelJSON, list, messages, create, join, leave, openDm, markRead };
