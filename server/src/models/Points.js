const mongoose = require('mongoose');

const pointsSchema = new mongoose.Schema({
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  playerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  overNumber: {
    type: Number,
    required: true
  },
  pointsAwarded: {
    type: Number,
    default: 0
  },
  cumulativePoints: {
    type: Number,
    default: 0
  },
  breakdown: {
    runPoints: { type: Number, default: 0 },
    boundaryPoints: { type: Number, default: 0 },
    sixPoints: { type: Number, default: 0 },
    fiftyBonus: { type: Number, default: 0 },
    centuryBonus: { type: Number, default: 0 },
    duckPenalty: { type: Number, default: 0 },
    wicketPoints: { type: Number, default: 0 },
    maidenPoints: { type: Number, default: 0 },
    catchPoints: { type: Number, default: 0 },
    stumpingPoints: { type: Number, default: 0 },
    runOutPoints: { type: Number, default: 0 },
    economyBonus: { type: Number, default: 0 },
    strikeRateBonus: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

pointsSchema.index({ matchId: 1, playerId: 1 });
pointsSchema.index({ userId: 1 });
pointsSchema.index({ teamId: 1 });

module.exports = mongoose.model('Points', pointsSchema);
