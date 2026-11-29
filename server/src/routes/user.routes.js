const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const schemas = require('../utils/schemas');
const users = require('../controllers/userController');

const router = Router();

router.use(requireAuth);
router.get('/', users.list);
router.patch('/me', validateBody(schemas.updateMe), users.updateMe);

module.exports = router;
