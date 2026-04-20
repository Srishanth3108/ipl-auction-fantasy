const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  matchName: {
    type: String,
    required: [true, 'Match name is required'],
    trim: true
  },
  team1: {
    type: String,
    required: [true, 'Team 1 is required'],
    trim: true
  },
  team2: {
    type: String,
    required: [true, 'Team 2 is required'],
    trim: true
  },
  venue: {
    type: String,
    required: [true, 'Venue is required'],
    trim: true
  },
  tossTime: {
    type: Date,
    required: true
  },
  matchStartTime: {
    type: Date,
    required: true
  },
  auctionCutoff: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  reAuctionEnabled: {
    type: Boolean,
    default: false
  },
  externalMatchId: {
    type: String,
    default: ''
  },
  liveScore: {
    team1Score: { type: String, default: '' },
    team2Score: { type: String, default: '' },
    currentOver: { type: Number, default: 0 },
    currentInnings: { type: Number, default: 1 },
    lastUpdated: { type: Date }
  },
  result: {
    winner: { type: String, default: '' },
    summary: { type: String, default: '' },
    margin: { type: String, default: '' }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

matchSchema.index({ status: 1 });
matchSchema.index({ matchStartTime: 1 });

module.exports = mongoose.model('Match', matchSchema);
