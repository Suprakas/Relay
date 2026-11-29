const env = require('../config/env');

function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err && err.code === 11000) {
    return res.status(409).json({ message: 'That already exists' });
  }
  const status = err.status || 500;
  if (status === 500 && !env.isTest) console.error(err); // eslint-disable-line no-console
  return res.status(status).json({
    message: status === 500 ? 'Something went wrong' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFound, errorHandler };
