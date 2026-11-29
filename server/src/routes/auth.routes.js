const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { validateBody } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const schemas = require('../utils/schemas');
const auth = require('../controllers/authController');

const router = Router();

// Slows down password guessing; successful logins don't count.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true });

router.post('/register', limiter, validateBody(schemas.register), auth.register);
router.post('/login', limiter, validateBody(schemas.login), auth.login);
router.get('/me', requireAuth, auth.me);

module.exports = router;
