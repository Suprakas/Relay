const mongoose = require('mongoose');

// When a user last read a channel. Unread = messages from others after this time.
const readSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  channel: { type: mongoose.Schema.Types.ObjectId, ref: 'Channel', required: true },
  lastReadAt: { type: Date, default: Date.now },
});

readSchema.index({ user: 1, channel: 1 }, { unique: true });

module.exports = mongoose.models.Read || mongoose.model('Read', readSchema);
