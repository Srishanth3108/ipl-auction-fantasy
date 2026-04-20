const Team = require('../models/Team');
const Points = require('../models/Points');
const Leaderboard = require('../models/Leaderboard');
const User = require('../models/User');
const { logAdminAction } = require('../middleware/audit');

exports.getMyTeam = async (req, res) => {
  try {
    const { matchId, roomId } = req.query;
    const filter = { userId: req.user._id };
    if (matchId) filter.matchId = matchId;
    if (roomId) filter.roomId = roomId;
    const teams = await Team.find(filter).populate('players.playerId').populate('matchId', 'matchName team1 team2').populate('roomId', 'roomCode status');
    res.json({ success: true, data: { teams } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch teams.' });
  }
};

exports.getTeamById = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id).populate('players.playerId').populate('userId', 'username avatar').populate('matchId', 'matchName');
    if (!team) return res.status(404).json({ success: false, message: 'Team not found.' });
    res.json({ success: true, data: { team } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch team.' });
  }
};

exports.getMatchPoints = async (req, res) => {
  try {
    const points = await Points.find({ matchId: req.params.matchId }).populate('playerId', 'name role').populate('userId', 'username').sort({ overNumber: -1 });
    res.json({ success: true, data: { points } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch points.' });
  }
};

exports.getWeeklyLeaderboard = async (req, res) => {
  try {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    let leaderboard = await Leaderboard.findOne({ weekStartDate: { $lte: now }, weekEndDate: { $gte: now } });
    if (!leaderboard) {
      const users = await User.find({ isActive: true }).sort({ weeklyPoints: -1 }).limit(100).select('username weeklyPoints');
      const rankings = users.map((u, i) => ({ userId: u._id, username: u.username, weeklyPoints: u.weeklyPoints, rank: i + 1, rewardStatus: 'pending' }));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      leaderboard = await Leaderboard.create({ weekStartDate: weekStart, weekEndDate: weekEnd, rankings });
    }
    res.json({ success: true, data: { leaderboard } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch leaderboard.' });
  }
};

exports.distributeRewards = async (req, res) => {
  try {
    const { weekStartDate } = req.body;
    const leaderboard = await Leaderboard.findOne({ weekStartDate: new Date(weekStartDate) });
    if (!leaderboard) return res.status(404).json({ success: false, message: 'Leaderboard not found.' });
    if (leaderboard.rewardsDistributed) return res.status(400).json({ success: false, message: 'Rewards already distributed.' });
    leaderboard.rewardsDistributed = true;
    leaderboard.distributedAt = new Date();
    leaderboard.distributedBy = req.user._id;
    leaderboard.rankings = leaderboard.rankings.map(r => ({ ...r.toObject(), rewardStatus: 'distributed' }));
    await leaderboard.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'distribute_rewards', targetType: 'leaderboard', targetId: leaderboard._id, ipAddress: req.ip });
    res.json({ success: true, message: 'Rewards distributed.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to distribute rewards.' });
  }
};
