const User = require('../models/User');

async function list(_req, res) {
  const users = await User.find().sort({ name: 1 });
  res.json({ users: users.map((u) => u.toPublic()) });
}

async function updateMe(req, res) {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user.toSelf() });
}

module.exports = { list, updateMe };
