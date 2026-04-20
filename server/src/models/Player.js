const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Player name is required'],
    trim: true
  },
  role: {
    type: String,
    enum: ['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact'],
    required: [true, 'Player role is required']
  },
  iplTeam: {
    type: String,
    required: [true, 'IPL team is required'],
    trim: true
  },
  basePrice: {
    type: Number,
    required: true,
    min: 0.2
  },
  lastMatchStats: {
    runs: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    economy: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },
    catches: { type: Number, default: 0 },
    balls: { type: Number, default: 0 },
    overs: { type: Number, default: 0 },
    summary: { type: String, default: '' }
  },
  injuryStatus: {
    type: String,
    enum: ['fit', 'doubtful', 'injured', 'unavailable'],
    default: 'fit'
  },
  isImpactPlayer: {
    type: Boolean,
    default: false
  },
  imageUrl: {
    type: String,
    default: ''
  },
  season: {
    type: String,
    default: '2026'
  },
  nationality: {
    type: String,
    default: 'India'
  }
}, {
  timestamps: true
});

playerSchema.index({ role: 1 });
playerSchema.index({ iplTeam: 1 });
playerSchema.index({ name: 'text' });

module.exports = mongoose.model('Player', playerSchema);
