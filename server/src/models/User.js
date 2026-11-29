const mongoose = require('mongoose');

const COLORS = ['violet', 'pink', 'green', 'amber', 'sky'];
const THEMES = ['aurora', 'ocean', 'sunset', 'forest', 'midnight'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    color: { type: String, enum: COLORS, default: 'violet' },
    theme: { type: String, enum: THEMES, default: 'aurora' },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return { id: String(this._id), name: this.name, color: this.color, lastSeen: this.lastSeen };
};

userSchema.methods.toSelf = function toSelf() {
  return { ...this.toPublic(), email: this.email, theme: this.theme };
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
module.exports.COLORS = COLORS;
module.exports.THEMES = THEMES;
