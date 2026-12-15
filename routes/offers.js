const router = require('express').Router();
const controller = require('../controllers/offersController');
const { requireAuth } = require('../middlewares/auth');

router.use(requireAuth);

router.post('/:id/accept', controller.accept);
router.post('/:id/reject', controller.reject);

module.exports = router;