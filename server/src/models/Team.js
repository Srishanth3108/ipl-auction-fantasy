const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  players: [{
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    soldPrice: { type: Number, default: 0 },
    role: { type: String, enum: ['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact'] },
    fantasyPoints: { type: Number, default: 0 },
    playerName: { type: String }
  }],
  totalSpent: {
    type: Number,
    default: 0
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  lockedAt: {
    type: Date
  }
}, {
  timestamps: true
});

teamSchema.index({ userId: 1, roomId: 1 });
teamSchema.index({ matchId: 1 });

module.exports = mongoose.model('Team', teamSchema);
