const router = require('express').Router();
const ac = require('../controllers/adminController');
const { authenticate, requireAdmin, requireSuperAdmin } = require('../middleware/auth');
const { mongoIdParam } = require('../middleware/validators');

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

// User management
router.get('/users', ac.getAllUsers);
router.get('/users/:id', mongoIdParam, ac.getUserById);
router.patch('/users/:id/suspend', mongoIdParam, ac.suspendUser);
router.patch('/users/:id/activate', mongoIdParam, ac.activateUser);
router.patch('/users/:id/role', requireSuperAdmin, mongoIdParam, ac.changeUserRole);
router.patch('/users/:id/reset-password', requireSuperAdmin, mongoIdParam, ac.resetUserPassword);

// Room control
router.get('/rooms', ac.getAllRooms);
router.patch('/rooms/:id/force-close', mongoIdParam, ac.forceCloseRoom);

// Analytics
router.get('/analytics', ac.getAnalytics);

// Audit logs
router.get('/audit-logs', ac.getAuditLogs);

module.exports = router;
