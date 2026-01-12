const express = require('express');
const { body } = require('express-validator');
const User = require('../models/User');
const { generateToken, generateRefreshToken, storeRefreshToken, revokeRefreshToken, verifyRefreshToken } = require('../utils/generateToken');
const { createAuditLog } = require('../utils/auditLogger');
const validate = require('../middleware/validation');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register user
// @access  Public
router.post('/register', [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['ADMIN', 'MANAGER', 'EMPLOYEE']).withMessage('Invalid role')
], validate, async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, role, managerId } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email, deletedAt: null });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User already exists'
      });
    }

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: role || 'EMPLOYEE',
      managerId: managerId || null
    });

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, refreshToken);

    // Audit log
    await createAuditLog(user._id, 'USER_REGISTERED', 'User', user._id, null, user.toObject(), {}, req);

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], validate, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check if user exists and is not deleted
    const user = await User.findOne({ email, deletedAt: null }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check if user is blocked
    if (user.status === 'deactivated' || user.status === 'banned') {
      return res.status(403).json({
        success: false,
        error: 'User account is blocked'
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, refreshToken);

    // Audit log
    await createAuditLog(user._id, 'USER_LOGIN', 'User', user._id, null, null, {}, req);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/auth/refresh
// @desc    Refresh access token
// @access  Public
router.post('/refresh', [
  body('refreshToken').notEmpty().withMessage('Refresh token is required')
], validate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // Verify refresh token
    const decoded = await verifyRefreshToken(refreshToken);

    // Get user
    const user = await User.findById(decoded.id);
    if (!user || user.deletedAt || user.status === 'deactivated' || user.status === 'banned') {
      return res.status(401).json({
        success: false,
        error: 'User not found or blocked'
      });
    }

    // Revoke old refresh token (rotation)
    await revokeRefreshToken(refreshToken);

    // Generate new tokens
    const newToken = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);
    await storeRefreshToken(user._id, newRefreshToken);

    res.json({
      success: true,
      data: {
        token: newToken,
        refreshToken: newRefreshToken
      }
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid refresh token'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (revoke refresh token)
// @access  Private
router.post('/logout', protect, [
  body('refreshToken').notEmpty().withMessage('Refresh token is required')
], validate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // Revoke refresh token
    await revokeRefreshToken(refreshToken);

    // Audit log
    await createAuditLog(req.user._id, 'USER_LOGOUT', 'User', req.user._id, null, null, {}, req);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        role: req.user.role,
        managerId: req.user.managerId,
        status: req.user.status
      }
    }
  });
});

module.exports = router;


