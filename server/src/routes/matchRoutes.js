const router = require('express').Router();
const mc = require('../controllers/matchController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { createMatchValidation, mongoIdParam } = require('../middleware/validators');

router.get('/', authenticate, mc.getAllMatches);
router.get('/:id', authenticate, mongoIdParam, mc.getMatchById);
router.post('/', authenticate, requireAdmin, createMatchValidation, mc.createMatch);
router.patch('/:id', authenticate, requireAdmin, mongoIdParam, mc.updateMatch);
router.delete('/:id', authenticate, requireAdmin, mongoIdParam, mc.deleteMatch);
router.patch('/:id/re-auction', authenticate, requireAdmin, mongoIdParam, mc.toggleReAuction);

module.exports = router;
