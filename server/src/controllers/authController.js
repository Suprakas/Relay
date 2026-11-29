const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/token');

async function register(req, res) {
  const { name, email, password, color } = req.body;
  if (await User.exists({ email })) {
    throw ApiError.conflict('This email is already registered', { email: 'This email is already registered' });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash, color });
  res.status(201).json({ token: signToken(user), user: user.toSelf() });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for a wrong email and a wrong password, so emails can't be probed.
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw ApiError.unauthorized('Email or password is incorrect');
  res.json({ token: signToken(user), user: user.toSelf() });
}

function me(req, res) {
  res.json({ user: req.user.toSelf() });
}

module.exports = { register, login, me };
