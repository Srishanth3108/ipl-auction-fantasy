const router = require('express').Router();
const auth = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { registerValidation, loginValidation, updateProfileValidation, createAdminValidation } = require('../middleware/validators');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, registerValidation, auth.register);
router.post('/login', authLimiter, loginValidation, auth.login);
router.post('/logout', authenticate, auth.logout);
router.get('/me', authenticate, auth.getMe);
router.patch('/me', authenticate, updateProfileValidation, auth.updateMe);
router.patch('/change-password', authenticate, auth.changePassword);
router.post('/admin/create', createAdminValidation, auth.createAdmin);
router.post('/super-admin/setup', auth.setupSuperAdmin);

module.exports = router;
