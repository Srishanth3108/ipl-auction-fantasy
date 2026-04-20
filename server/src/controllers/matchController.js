const Match = require('../models/Match');
const { logAdminAction } = require('../middleware/audit');

exports.getAllMatches = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const matches = await Match.find(filter).sort({ matchStartTime: -1 }).populate('createdBy', 'username');
    res.json({ success: true, data: { matches } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch matches.' });
  }
};

exports.getMatchById = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id).populate('createdBy', 'username');
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    res.json({ success: true, data: { match } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch match.' });
  }
};

exports.createMatch = async (req, res) => {
  try {
    const { matchName, team1, team2, venue, tossTime, matchStartTime, auctionCutoff, externalMatchId, reAuctionEnabled } = req.body;
    const match = await Match.create({
      matchName, team1, team2, venue, tossTime, matchStartTime, auctionCutoff,
      externalMatchId: externalMatchId || '',
      reAuctionEnabled: reAuctionEnabled || false,
      createdBy: req.user._id
    });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'create_match', targetType: 'match', targetId: match._id, details: { matchName }, ipAddress: req.ip });
    res.status(201).json({ success: true, message: 'Match created.', data: { match } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create match.' });
  }
};

exports.updateMatch = async (req, res) => {
  try {
    const match = await Match.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'update_match', targetType: 'match', targetId: match._id, details: { updates: Object.keys(req.body) }, ipAddress: req.ip });
    res.json({ success: true, message: 'Match updated.', data: { match } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update match.' });
  }
};

exports.deleteMatch = async (req, res) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'delete_match', targetType: 'match', targetId: match._id, details: { matchName: match.matchName }, ipAddress: req.ip });
    res.json({ success: true, message: 'Match deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete match.' });
  }
};

exports.toggleReAuction = async (req, res) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    match.reAuctionEnabled = !match.reAuctionEnabled;
    await match.save();
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'toggle_reauction', targetType: 'match', targetId: match._id, details: { reAuctionEnabled: match.reAuctionEnabled }, ipAddress: req.ip });
    res.json({ success: true, message: `Re-auction ${match.reAuctionEnabled ? 'enabled' : 'disabled'}.`, data: { match } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to toggle re-auction.' });
  }
};
