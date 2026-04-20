const User = require('../models/User');
const Match = require('../models/Match');
const Room = require('../models/Room');
const Player = require('../models/Player');
const Auction = require('../models/Auction');
const Team = require('../models/Team');
const AdminAudit = require('../models/AdminAudit');
const { logAdminAction } = require('../middleware/audit');

// ============ USER MANAGEMENT ============

exports.getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { role, search, isActive } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (search) {
      filter.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select('-passwordHash -refreshTokens'),
      User.countDocuments(filter)
    ]);
    res.json({ success: true, data: { users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash -refreshTokens');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    const matchCount = await Team.countDocuments({ userId: user._id });
    res.json({ success: true, data: { user, stats: { matchCount, wins: user.wins || 0, losses: user.losses || 0 } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch user.' });
  }
};

exports.suspendUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'super-admin') return res.status(403).json({ success: false, message: 'Cannot suspend super admin.' });
    if (user.role === 'admin' && req.user.role !== 'super-admin') {
      return res.status(403).json({ success: false, message: 'Only super admin can suspend admins.' });
    }
    user.isActive = false;
    await user.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'suspend_user', targetType: 'user', targetId: user._id, details: { email: user.email }, ipAddress: req.ip });
    res.json({ success: true, message: `User ${user.email} suspended.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to suspend user.' });
  }
};

exports.activateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.isActive = true;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'activate_user', targetType: 'user', targetId: user._id, details: { email: user.email }, ipAddress: req.ip });
    res.json({ success: true, message: `User ${user.email} activated.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to activate user.' });
  }
};

exports.changeUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role must be user or admin.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'super-admin') return res.status(403).json({ success: false, message: 'Cannot change super admin role.' });
    const prev = user.role;
    user.role = role;
    await user.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'create_admin', targetType: 'user', targetId: user._id, details: { previousRole: prev, newRole: role }, ipAddress: req.ip });
    res.json({ success: true, message: `Role changed from ${prev} to ${role}.`, data: { user: user.toSafeObject() } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to change role.' });
  }
};

exports.resetUserPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.passwordHash = newPassword;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'reset_password', targetType: 'user', targetId: user._id, details: { email: user.email }, ipAddress: req.ip });
    res.json({ success: true, message: `Password reset for ${user.email}.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};

// ============ ROOM CONTROL ============

exports.getAllRooms = async (req, res) => {
  try {
    const { status, matchId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (matchId) filter.matchId = matchId;
    const rooms = await Room.find(filter)
      .populate('matchId', 'matchName team1 team2 status')
      .populate('createdBy', 'username email')
      .populate('participants', 'username email')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { rooms } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch rooms.' });
  }
};

exports.forceCloseRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    room.status = 'completed';
    await room.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'force_close_room', targetType: 'room', targetId: room._id, details: { roomCode: room.roomCode }, ipAddress: req.ip });
    res.json({ success: true, message: `Room ${room.roomCode} force-closed.` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to close room.' });
  }
};

// ============ ANALYTICS ============

exports.getAnalytics = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const [totalUsers, activeUsers, totalMatches, liveMatches, totalRooms, activeRooms, todayUsers, totalPlayers] = await Promise.all([
      User.countDocuments(), User.countDocuments({ isActive: true }),
      Match.countDocuments(), Match.countDocuments({ status: 'live' }),
      Room.countDocuments(), Room.countDocuments({ status: { $in: ['waiting', 'auction', 're-auction'] } }),
      User.countDocuments({ createdAt: { $gte: today } }), Player.countDocuments()
    ]);
    const totalBids = await Auction.aggregate([{ $group: { _id: null, total: { $sum: { $size: '$bids' } } } }]);
    const avgTeam = await Team.aggregate([{ $group: { _id: null, avg: { $avg: '$totalSpent' } } }]);
    const recentLogs = await AdminAudit.find().sort({ createdAt: -1 }).limit(20).populate('adminId', 'username email');
    res.json({
      success: true,
      data: {
        overview: { totalUsers, activeUsers, newUsersToday: todayUsers, totalMatches, liveMatches, totalRooms, activeRooms, totalBids: totalBids[0]?.total || 0, totalPlayers, avgTeamValue: avgTeam[0]?.avg?.toFixed(2) || 0 },
        recentActivity: recentLogs
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch analytics.' });
  }
};

// ============ AUDIT LOGS ============

exports.getAuditLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    const { action, adminId } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (adminId) filter.adminId = adminId;
    const [logs, total] = await Promise.all([
      AdminAudit.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('adminId', 'username email'),
      AdminAudit.countDocuments(filter)
    ]);
    res.json({ success: true, data: { logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs.' });
  }
};
