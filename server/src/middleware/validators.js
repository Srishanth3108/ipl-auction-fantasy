const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation errors
 */
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};

// ============ AUTH VALIDATORS ============

const registerValidation = [
  body('email')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/\d/).withMessage('Password must contain a number'),
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, underscores'),
  handleValidation
];

const loginValidation = [
  body('email')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  handleValidation
];

const updateProfileValidation = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('avatar')
    .optional()
    .isURL().withMessage('Avatar must be a valid URL'),
  handleValidation
];

// ============ MATCH VALIDATORS ============

const createMatchValidation = [
  body('matchName').trim().notEmpty().withMessage('Match name is required'),
  body('team1').trim().notEmpty().withMessage('Team 1 is required'),
  body('team2').trim().notEmpty().withMessage('Team 2 is required'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('tossTime').isISO8601().withMessage('Valid toss time is required'),
  body('matchStartTime').isISO8601().withMessage('Valid match start time is required'),
  body('auctionCutoff').isISO8601().withMessage('Valid auction cutoff time is required'),
  handleValidation
];

// ============ ROOM VALIDATORS ============

const createRoomValidation = [
  body('matchId').isMongoId().withMessage('Valid match ID is required'),
  body('timerSeconds')
    .optional()
    .isIn([10, 20, 30]).withMessage('Timer must be 10, 20, or 30 seconds'),
  body('budgetCap')
    .optional()
    .isFloat({ min: 50, max: 200 }).withMessage('Budget cap must be between 50 and 200 Cr'),
  body('maxUsers')
    .optional()
    .isInt({ min: 2, max: 8 }).withMessage('Max users must be between 2 and 8'),
  handleValidation
];

// ============ PLAYER VALIDATORS ============

const createPlayerValidation = [
  body('name').trim().notEmpty().withMessage('Player name is required'),
  body('role')
    .isIn(['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact'])
    .withMessage('Valid role is required'),
  body('iplTeam').trim().notEmpty().withMessage('IPL team is required'),
  body('basePrice')
    .isFloat({ min: 0.2 }).withMessage('Base price must be at least 0.2 Cr'),
  handleValidation
];

// ============ ADMIN VALIDATORS ============

const createAdminValidation = [
  body('email')
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Admin password must be at least 8 characters'),
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('adminSecret')
    .notEmpty().withMessage('Admin secret is required'),
  handleValidation
];

const mongoIdParam = [
  param('id').isMongoId().withMessage('Invalid ID format'),
  handleValidation
];

module.exports = {
  registerValidation,
  loginValidation,
  updateProfileValidation,
  createMatchValidation,
  createRoomValidation,
  createPlayerValidation,
  createAdminValidation,
  mongoIdParam,
  handleValidation
};
