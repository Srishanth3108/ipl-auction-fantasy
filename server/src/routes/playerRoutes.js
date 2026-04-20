const router = require('express').Router();
const pc = require('../controllers/playerController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { createPlayerValidation, mongoIdParam } = require('../middleware/validators');

router.get('/', authenticate, pc.getAllPlayers);
router.get('/:id', authenticate, mongoIdParam, pc.getPlayerById);
router.post('/', authenticate, requireAdmin, createPlayerValidation, pc.createPlayer);
router.post('/import', authenticate, requireAdmin, pc.importPlayers);
router.patch('/:id', authenticate, requireAdmin, mongoIdParam, pc.updatePlayer);
router.patch('/:id/injury', authenticate, requireAdmin, mongoIdParam, pc.updateInjuryStatus);
router.delete('/:id', authenticate, requireAdmin, mongoIdParam, pc.deletePlayer);

module.exports = router;
