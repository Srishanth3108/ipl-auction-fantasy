const Room = require('../models/Room');
const Match = require('../models/Match');
const Team = require('../models/Team');

exports.getRooms = async (req, res) => {
  try {
    const { matchId, status } = req.query;
    const filter = {};
    if (matchId) filter.matchId = matchId;
    if (status) filter.status = status;
    const rooms = await Room.find(filter)
      .populate('matchId', 'matchName team1 team2 status matchStartTime')
      .populate('createdBy', 'username')
      .populate('participants', 'username avatar')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: { rooms } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch rooms.' });
  }
};

exports.createRoom = async (req, res) => {
  try {
    const { matchId, timerSeconds, budgetCap, maxUsers, roomName } = req.body;
    const match = await Match.findById(matchId);
    if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
    if (match.status === 'completed' || match.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot create room for this match.' });
    }
    const now = new Date();
    if (match.auctionCutoff && now >= match.auctionCutoff) {
      return res.status(400).json({ success: false, message: 'Auction cutoff time has passed.' });
    }
    const roomCode = await Room.generateRoomCode();
    const room = await Room.create({
      matchId, createdBy: req.user._id, roomCode,
      roomName: roomName || `Room ${roomCode}`,
      timerSeconds: timerSeconds || 20,
      budgetCap: budgetCap || 100,
      maxUsers: maxUsers || 2,
      participants: [req.user._id]
    });
    // Create empty team for creator
    await Team.create({ userId: req.user._id, roomId: room._id, matchId });
    const populated = await Room.findById(room._id)
      .populate('matchId', 'matchName team1 team2')
      .populate('participants', 'username avatar');
    res.status(201).json({ success: true, message: 'Room created.', data: { room: populated } });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({ success: false, message: 'Failed to create room.' });
  }
};

exports.getRoomById = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id)
      .populate('matchId')
      .populate('createdBy', 'username avatar')
      .populate('participants', 'username avatar');
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    res.json({ success: true, data: { room } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch room.' });
  }
};

exports.joinRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.status !== 'waiting') {
      return res.status(400).json({ success: false, message: 'Room is no longer accepting participants.' });
    }
    if (room.participants.length >= room.maxUsers) {
      return res.status(400).json({ success: false, message: 'Room is full.' });
    }
    if (room.participants.includes(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You are already in this room.' });
    }
    room.participants.push(req.user._id);
    await room.save();
    await Team.create({ userId: req.user._id, roomId: room._id, matchId: room.matchId });
    const populated = await Room.findById(room._id)
      .populate('matchId', 'matchName team1 team2')
      .populate('participants', 'username avatar');
    res.json({ success: true, message: 'Joined room.', data: { room: populated } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to join room.' });
  }
};

exports.joinRoomByCode = async (req, res) => {
  try {
    const { roomCode } = req.body;
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.status !== 'waiting') return res.status(400).json({ success: false, message: 'Room is not accepting participants.' });
    if (room.participants.length >= room.maxUsers) return res.status(400).json({ success: false, message: 'Room is full.' });
    if (room.participants.includes(req.user._id)) return res.status(400).json({ success: false, message: 'Already in this room.' });
    room.participants.push(req.user._id);
    await room.save();
    await Team.create({ userId: req.user._id, roomId: room._id, matchId: room.matchId });
    const populated = await Room.findById(room._id).populate('matchId', 'matchName team1 team2').populate('participants', 'username avatar');
    res.json({ success: true, message: 'Joined room.', data: { room: populated } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to join room.' });
  }
};

exports.leaveRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.status !== 'waiting') return res.status(400).json({ success: false, message: 'Cannot leave after auction starts.' });
    room.participants = room.participants.filter(p => p.toString() !== req.user._id.toString());
    await room.save();
    await Team.findOneAndDelete({ userId: req.user._id, roomId: room._id });
    res.json({ success: true, message: 'Left room.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to leave room.' });
  }
};
