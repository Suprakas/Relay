const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { readToken } = require('../utils/token');

async function requireAuth(req, _res, next) {
  const header = req.get('authorization') || '';
  const userId = readToken(header.startsWith('Bearer ') ? header.slice(7) : null);
  if (!userId) return next(ApiError.unauthorized());

  const user = await User.findById(userId);
  if (!user) return next(ApiError.unauthorized());
  req.user = user;
  return next();
}

module.exports = { requireAuth };
