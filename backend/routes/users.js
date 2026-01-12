const express = require('express');
const { body, query } = require('express-validator');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const validate = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

// @route   GET /api/users
// @desc    Get all users (with RBAC)
// @access  Private
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], validate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = { deletedAt: null };

    // RBAC: Admin sees all, Manager sees assigned employees, Employee sees only self
    if (req.user.role === 'EMPLOYEE') {
      query._id = req.user._id;
    } else if (req.user.role === 'MANAGER') {
      query.$or = [
        { _id: req.user._id },
        { managerId: req.user._id }
      ];
    }
    // Admin sees all (no additional query filter)

    const users = await User.find(query)
      .select('-password')
      .populate('managerId', 'firstName lastName email')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private
router.get('/:id', async (req, res, next) => {
  try {
    let query = { _id: req.params.id, deletedAt: null };

    // RBAC: Check access
    if (req.user.role === 'EMPLOYEE') {
      if (req.params.id !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }
    } else if (req.user.role === 'MANAGER') {
      const user = await User.findById(req.params.id);
      if (!user || (user.managerId?.toString() !== req.user._id.toString() && req.params.id !== req.user._id.toString())) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }
    }

    const user = await User.findOne(query)
      .select('-password')
      .populate('managerId', 'firstName lastName email');

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/users
// @desc    Create user (Admin only)
// @access  Private/Admin
router.post('/', authorize('ADMIN'), [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['ADMIN', 'MANAGER', 'EMPLOYEE']).withMessage('Invalid role'),
  body('managerId').optional().isMongoId().withMessage('Invalid manager ID')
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

    // Validate manager if provided
    if (managerId) {
      const manager = await User.findById(managerId);
      if (!manager || manager.role !== 'MANAGER') {
        return res.status(400).json({
          success: false,
          error: 'Invalid manager'
        });
      }
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role,
      managerId: managerId || null
    });

    // Audit log
    await createAuditLog(req.user._id, 'CREATE_USER', 'User', user._id, null, user.toObject(), {}, req);

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          managerId: user.managerId
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private
router.put('/:id', [
  body('firstName').optional().trim().notEmpty(),
  body('lastName').optional().trim().notEmpty(),
  body('email').optional().isEmail(),
  body('role').optional().isIn(['ADMIN', 'MANAGER', 'EMPLOYEE']),
  body('managerId').optional().isMongoId()
], validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user || user.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // RBAC: Admin can update anyone, Manager can update assigned employees, Employee can only update self
    if (req.user.role === 'EMPLOYEE' && req.params.id !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    if (req.user.role === 'MANAGER') {
      if (req.params.id !== req.user._id.toString() && user.managerId?.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }
      // Manager cannot change role
      delete req.body.role;
    }

    // Only Admin can change role
    if (req.body.role && req.user.role !== 'ADMIN') {
      delete req.body.role;
    }

    const previousState = user.toObject();

    // Update user
    Object.assign(user, req.body);
    await user.save();

    // Audit log
    await createAuditLog(req.user._id, 'UPDATE_USER', 'User', user._id, previousState, user.toObject(), {}, req);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          managerId: user.managerId
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/users/:id
// @desc    Soft delete user (Admin only)
// @access  Private/Admin
router.delete('/:id', authorize('ADMIN'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user || user.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Cannot delete self
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete yourself'
      });
    }

    const previousState = user.toObject();
    await user.softDelete();

    // Audit log
    await createAuditLog(req.user._id, 'DELETE_USER', 'User', user._id, previousState, null, {}, req);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   PATCH /api/users/:id/role
// @desc    Assign role (Admin only)
// @access  Private/Admin
router.patch('/:id/role', authorize('ADMIN'), [
  body('role').isIn(['ADMIN', 'MANAGER', 'EMPLOYEE']).withMessage('Invalid role')
], validate, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user || user.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const previousState = user.toObject();
    user.role = req.body.role;
    await user.save();

    // Audit log
    await createAuditLog(req.user._id, 'ASSIGN_ROLE', 'User', user._id, previousState, user.toObject(), {}, req);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


