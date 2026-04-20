const mongoose = require('mongoose');

const leaderboardSchema = new mongoose.Schema({
  weekStartDate: {
    type: Date,
    required: true
  },
  weekEndDate: {
    type: Date,
    required: true
  },
  rankings: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String,
    weeklyPoints: { type: Number, default: 0 },
    rank: Number,
    rewardStatus: {
      type: String,
      enum: ['pending', 'distributed', 'none'],
      default: 'pending'
    }
  }],
  rewardsDistributed: {
    type: Boolean,
    default: false
  },
  distributedAt: {
    type: Date
  },
  distributedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

leaderboardSchema.index({ weekStartDate: 1, weekEndDate: 1 });

module.exports = mongoose.model('Leaderboard', leaderboardSchema);
