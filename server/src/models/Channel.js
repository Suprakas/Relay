const mongoose = require('mongoose');

// A private chat is a channel of type "dm" with exactly two members.
// dmKey is the two user ids sorted and joined, so each pair gets one chat.
const channelSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['channel', 'dm'], default: 'channel' },
    name: { type: String, trim: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 140, default: '' },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    dmKey: { type: String },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

channelSchema.index({ dmKey: 1 }, { unique: true, partialFilterExpression: { type: 'dm' } });
channelSchema.index({ type: 1, name: 1 }, { unique: true, partialFilterExpression: { type: 'channel' } });

channelSchema.statics.dmKeyFor = (a, b) => [String(a), String(b)].sort().join(':');

channelSchema.methods.isMember = function isMember(userId) {
  return this.members.some((m) => String(m._id || m) === String(userId));
};

module.exports = mongoose.models.Channel || mongoose.model('Channel', channelSchema);
