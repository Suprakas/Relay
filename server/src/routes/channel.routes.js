const { Router } = require('express');
const { requireAuth } = require('../middleware/auth');
const channels = require('../controllers/channelController');

const router = Router();

router.use(requireAuth);
router.get('/', channels.list);
router.get('/:id/messages', channels.messages);

module.exports = router;
