const router = require('express').Router();
const controller = require('../controllers/conversationsController');
const { requireAuth } = require('../middlewares/auth');

router.use(requireAuth);

router.post('/', controller.open);
router.get('/', controller.listMine);
router.get('/:id/messages', controller.listMessages);
router.post('/:id/messages', controller.sendMessage);
router.post('/:id/offers', controller.createOffer);

module.exports = router;