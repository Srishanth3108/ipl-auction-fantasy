const router = require('express').Router();
const tc = require('../controllers/teamController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/my', authenticate, tc.getMyTeam);
router.get('/:id', authenticate, tc.getTeamById);
router.get('/points/match/:matchId', authenticate, tc.getMatchPoints);
router.get('/leaderboard/weekly', authenticate, tc.getWeeklyLeaderboard);
router.patch('/leaderboard/distribute', authenticate, requireAdmin, tc.distributeRewards);

module.exports = router;
