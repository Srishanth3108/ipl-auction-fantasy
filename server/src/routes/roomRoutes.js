const router = require('express').Router();
const rc = require('../controllers/roomController');
const { authenticate } = require('../middleware/auth');
const { createRoomValidation, mongoIdParam } = require('../middleware/validators');

router.get('/', authenticate, rc.getRooms);
router.post('/', authenticate, createRoomValidation, rc.createRoom);
router.get('/:id', authenticate, mongoIdParam, rc.getRoomById);
router.post('/:id/join', authenticate, mongoIdParam, rc.joinRoom);
router.post('/join-by-code', authenticate, rc.joinRoomByCode);
router.post('/:id/leave', authenticate, mongoIdParam, rc.leaveRoom);

module.exports = router;
