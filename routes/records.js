const router = require('express').Router();
const controller = require('../controllers/recordsController');
const { requireAuth } = require('../middlewares/auth');

router.get('/', controller.list);
router.get('/:id', controller.getOne);
router.patch('/:id', requireAuth, controller.update);
router.post('/', requireAuth, controller.create);
router.delete('/:id', requireAuth, controller.remove);

module.exports = router;