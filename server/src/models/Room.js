const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  matchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  roomCode: {
    type: String,
    unique: true,
    required: true
  },
  roomName: {
    type: String,
    default: 'Auction Room'
  },
  timerSeconds: {
    type: Number,
    enum: [10, 20, 30],
    default: 20
  },
  budgetCap: {
    type: Number,
    default: 100, // 100 Crores
    min: 50,
    max: 200
  },
  maxUsers: {
    type: Number,
    default: 2,
    min: 2,
    max: 8
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  status: {
    type: String,
    enum: ['waiting', 'auction', 're-auction', 'locked', 'completed'],
    default: 'waiting'
  },
  currentCategory: {
    type: String,
    enum: ['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact', null],
    default: null
  },
  currentPlayerIndex: {
    type: Number,
    default: 0
  },
  auctionStartedAt: {
    type: Date
  }
}, {
  timestamps: true
});

roomSchema.index({ matchId: 1 });
roomSchema.index({ status: 1 });

// Generate unique 6-char room code
roomSchema.statics.generateRoomCode = async function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code;
  let exists = true;
  
  while (exists) {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    exists = await this.findOne({ roomCode: code });
  }
  
  return code;
};

module.exports = mongoose.model('Room', roomSchema);
