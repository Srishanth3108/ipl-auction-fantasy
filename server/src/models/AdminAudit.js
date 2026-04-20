const mongoose = require('mongoose');

const adminAuditSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  adminEmail: {
    type: String,
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      'create_match', 'update_match', 'delete_match',
      'toggle_reauction',
      'import_players', 'update_player', 'update_injury',
      'force_close_room', 'update_room',
      'create_admin', 'suspend_user', 'activate_user', 'reset_password',
      'distribute_rewards',
      'update_scoring', 'update_rules',
      'update_api_config',
      'login', 'logout'
    ]
  },
  targetType: {
    type: String,
    enum: ['match', 'player', 'room', 'user', 'leaderboard', 'system', 'auth'],
    default: 'system'
  },
  targetId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  ipAddress: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

adminAuditSchema.index({ adminId: 1 });
adminAuditSchema.index({ action: 1 });
adminAuditSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AdminAudit', adminAuditSchema);
