const AdminAudit = require('../models/AdminAudit');

/**
 * Log admin actions to the audit trail
 * @param {Object} params
 * @param {string} params.adminId - Admin user ID
 * @param {string} params.adminEmail - Admin email
 * @param {string} params.action - Action type
 * @param {string} params.targetType - Target entity type
 * @param {string} [params.targetId] - Target entity ID
 * @param {Object} [params.details] - Additional details
 * @param {string} [params.ipAddress] - Request IP
 */
const logAdminAction = async ({ adminId, adminEmail, action, targetType, targetId = null, details = {}, ipAddress = '' }) => {
  try {
    await AdminAudit.create({
      adminId,
      adminEmail,
      action,
      targetType,
      targetId,
      details,
      ipAddress
    });
  } catch (error) {
    console.error('Failed to log admin action:', error.message);
    // Don't throw — audit logging should not break the main flow
  }
};

/**
 * Express middleware factory to auto-log admin actions
 * @param {string} action - Action type
 * @param {string} targetType - Target entity type
 */
const auditMiddleware = (action, targetType) => {
  return (req, res, next) => {
    // Store audit info for the controller to finalize
    req.auditAction = action;
    req.auditTargetType = targetType;
    req.auditIp = req.ip || req.connection.remoteAddress;
    next();
  };
};

module.exports = { logAdminAction, auditMiddleware };
