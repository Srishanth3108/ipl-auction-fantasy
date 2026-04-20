const Player = require('../models/Player');
const { logAdminAction } = require('../middleware/audit');

exports.getAllPlayers = async (req, res) => {
  try {
    const { role, iplTeam, search, injuryStatus } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (iplTeam) filter.iplTeam = iplTeam;
    if (injuryStatus) filter.injuryStatus = injuryStatus;
    if (search) filter.name = { $regex: search, $options: 'i' };
    const players = await Player.find(filter).sort({ role: 1, name: 1 });
    res.json({ success: true, data: { players, total: players.length } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch players.' });
  }
};

exports.getPlayerById = async (req, res) => {
  try {
    const player = await Player.findById(req.params.id);
    if (!player) return res.status(404).json({ success: false, message: 'Player not found.' });
    res.json({ success: true, data: { player } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch player.' });
  }
};

exports.createPlayer = async (req, res) => {
  try {
    const player = await Player.create(req.body);
    res.status(201).json({ success: true, message: 'Player created.', data: { player } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create player.' });
  }
};

exports.updatePlayer = async (req, res) => {
  try {
    const player = await Player.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!player) return res.status(404).json({ success: false, message: 'Player not found.' });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'update_player', targetType: 'player', targetId: player._id, details: { updates: Object.keys(req.body) }, ipAddress: req.ip });
    res.json({ success: true, message: 'Player updated.', data: { player } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update player.' });
  }
};

exports.updateInjuryStatus = async (req, res) => {
  try {
    const { injuryStatus } = req.body;
    if (!['fit', 'doubtful', 'injured', 'unavailable'].includes(injuryStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid injury status.' });
    }
    const player = await Player.findByIdAndUpdate(req.params.id, { injuryStatus }, { new: true });
    if (!player) return res.status(404).json({ success: false, message: 'Player not found.' });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'update_injury', targetType: 'player', targetId: player._id, details: { injuryStatus }, ipAddress: req.ip });
    res.json({ success: true, message: 'Injury status updated.', data: { player } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update injury status.' });
  }
};

exports.importPlayers = async (req, res) => {
  try {
    const { players } = req.body;
    if (!players || !Array.isArray(players) || players.length === 0) {
      return res.status(400).json({ success: false, message: 'Players array is required.' });
    }
    const result = await Player.insertMany(players, { ordered: false });
    await logAdminAction({ adminId: req.user._id, adminEmail: req.user.email, action: 'import_players', targetType: 'player', details: { count: result.length }, ipAddress: req.ip });
    res.status(201).json({ success: true, message: `${result.length} players imported.`, data: { count: result.length } });
  } catch (error) {
    if (error.insertedDocs) {
      res.status(207).json({ success: true, message: `${error.insertedDocs.length} players imported, some duplicates skipped.` });
    } else {
      res.status(500).json({ success: false, message: 'Failed to import players.' });
    }
  }
};

exports.deletePlayer = async (req, res) => {
  try {
    const player = await Player.findByIdAndDelete(req.params.id);
    if (!player) return res.status(404).json({ success: false, message: 'Player not found.' });
    res.json({ success: true, message: 'Player deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete player.' });
  }
};
