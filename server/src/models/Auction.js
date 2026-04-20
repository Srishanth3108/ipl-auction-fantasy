const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema({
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
  playerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  currentBid: {
    type: Number,
    default: 0
  },
  currentBidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  bids: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String,
    amount: Number,
    timestamp: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ['active', 'sold', 'unsold'],
    default: 'active'
  },
  soldTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  soldPrice: {
    type: Number,
    default: 0
  },
  timerStartedAt: {
    type: Date
  },
  category: {
    type: String,
    enum: ['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact']
  },
  isReAuction: {
    type: Boolean,
    default: false
  },
  droppedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

auctionSchema.index({ roomId: 1 });
auctionSchema.index({ playerId: 1, roomId: 1 });
auctionSchema.index({ status: 1 });

module.exports = mongoose.model('Auction', auctionSchema);
