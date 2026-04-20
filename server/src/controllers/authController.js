const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { logAdminAction } = require('../middleware/audit');

/**
 * Generate JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRY || '7d' }
  );
};

/**
 * Set JWT token as HTTP-only cookie
 */
const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
};

/**
 * POST /api/auth/register
 * Register a new user
 */
exports.register = async (req, res) => {
  try {
    const { email, password, username } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    // Create user
    const user = await User.create({
      email,
      passwordHash: password, // Will be hashed by pre-save hook
      username
    });

    // Generate token
    const token = generateToken(user);
    setTokenCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        token,
        user: user.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again.'
    });
  }
};

/**
 * POST /api/auth/login
 * Login user (supports both user and admin login)
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findOne({ email }).select('+passwordHash');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Check if account is locked
    if (user.isLocked()) {
      return res.status(423).json({
        success: false,
        message: 'Account temporarily locked due to too many failed attempts. Try again in 15 minutes.'
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account has been suspended. Contact admin.'
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      await user.incrementLoginAttempts();
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Reset login attempts on successful login
    await User.updateOne(
      { _id: user._id },
      { $set: { loginAttempts: 0, lastLogin: new Date() }, $unset: { lockUntil: 1 } }
    );

    // Generate token
    const token = generateToken(user);
    setTokenCookie(res, token);

    // Log admin login
    if (user.role === 'admin' || user.role === 'super-admin') {
      await logAdminAction({
        adminId: user._id,
        adminEmail: user.email,
        action: 'login',
        targetType: 'auth',
        details: { loginTime: new Date() },
        ipAddress: req.ip
      });
    }

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: user.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again.'
    });
  }
};

/**
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
  try {
    // Log admin logout
    if (req.user.role === 'admin' || req.user.role === 'super-admin') {
      await logAdminAction({
        adminId: req.user._id,
        adminEmail: req.user.email,
        action: 'logout',
        targetType: 'auth',
        ipAddress: req.ip
      });
    }

    res.cookie('token', '', { maxAge: 0 });
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Logout failed.'
    });
  }
};

/**
 * GET /api/auth/me
 * Get current user profile
 */
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: { user: user.toSafeObject() }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch profile.'
    });
  }
};

/**
 * PATCH /api/auth/me
 * Update current user profile
 */
exports.updateMe = async (req, res) => {
  try {
    const { username, avatar } = req.body;
    const updateData = {};

    if (username) updateData.username = username;
    if (avatar) updateData.avatar = avatar;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: user.toSafeObject() }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update profile.'
    });
  }
};

/**
 * POST /api/auth/admin/create
 * Create a new admin account (super-admin only or via ADMIN_SECRET)
 */
exports.createAdmin = async (req, res) => {
  try {
    const { email, password, username, adminSecret } = req.body;

    // Verify admin secret
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin secret.'
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      // If user exists and is not admin, upgrade role
      if (existingUser.role === 'user') {
        existingUser.role = 'admin';
        await existingUser.save();

        return res.json({
          success: true,
          message: 'Existing user promoted to admin',
          data: { user: existingUser.toSafeObject() }
        });
      }
      return res.status(400).json({
        success: false,
        message: 'This email already has admin access.'
      });
    }

    // Create admin user
    const admin = await User.create({
      email,
      passwordHash: password,
      username,
      role: 'admin'
    });

    // Log the action
    const actorId = req.user ? req.user._id : admin._id;
    const actorEmail = req.user ? req.user.email : admin.email;

    await logAdminAction({
      adminId: actorId,
      adminEmail: actorEmail,
      action: 'create_admin',
      targetType: 'user',
      targetId: admin._id,
      details: { newAdminEmail: email },
      ipAddress: req.ip
    });

    const token = generateToken(admin);
    setTokenCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      data: {
        token,
        user: admin.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create admin account.'
    });
  }
};

/**
 * POST /api/auth/super-admin/setup
 * One-time super-admin setup (only works if no super-admin exists)
 */
exports.setupSuperAdmin = async (req, res) => {
  try {
    const { email, password, username, adminSecret } = req.body;

    // Verify admin secret
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin secret.'
      });
    }

    // Check if super-admin already exists
    const existingSuperAdmin = await User.findOne({ role: 'super-admin' });
    if (existingSuperAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Super admin already exists. Contact existing super admin.'
      });
    }

    // Create super-admin
    const superAdmin = await User.create({
      email,
      passwordHash: password,
      username,
      role: 'super-admin'
    });

    const token = generateToken(superAdmin);
    setTokenCookie(res, token);

    await logAdminAction({
      adminId: superAdmin._id,
      adminEmail: superAdmin.email,
      action: 'create_admin',
      targetType: 'user',
      targetId: superAdmin._id,
      details: { type: 'super-admin-setup' },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'Super admin created successfully',
      data: {
        token,
        user: superAdmin.toSafeObject()
      }
    });
  } catch (error) {
    console.error('Super admin setup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create super admin.'
    });
  }
};

/**
 * PATCH /api/auth/change-password
 * Change current user's password
 */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+passwordHash');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.'
      });
    }

    user.passwordHash = newPassword; // Will be hashed by pre-save
    await user.save();

    const token = generateToken(user);
    setTokenCookie(res, token);

    res.json({
      success: true,
      message: 'Password changed successfully',
      data: { token }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to change password.'
    });
  }
};
