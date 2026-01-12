const express = require('express');
const { query } = require('express-validator');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validation');

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(authorize('ADMIN'));

// @route   GET /api/audit
// @desc    Get audit logs (Admin only, filterable & paginated)
// @access  Private/Admin
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('entityType').optional().isIn(['User', 'Request', 'ApprovalFlow']),
  query('action').optional().trim(),
  query('userId').optional().isMongoId(),
  query('entityId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], validate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = {};

    // Apply filters
    if (req.query.entityType) {
      query.entityType = req.query.entityType;
    }
    if (req.query.action) {
      query.action = { $regex: req.query.action, $options: 'i' };
    }
    if (req.query.userId) {
      query.user = req.query.userId;
    }
    if (req.query.entityId) {
      query.entityId = req.query.entityId;
    }
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) {
        query.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.createdAt.$lte = new Date(req.query.endDate);
      }
    }

    const logs = await AuditLog.find(query)
      .populate('user', 'firstName lastName email role')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await AuditLog.countDocuments(query);

    res.json({
      success: true,
      data: {
        logs,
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

// @route   GET /api/audit/:id
// @desc    Get audit log by ID
// @access  Private/Admin
router.get('/:id', async (req, res, next) => {
  try {
    const log = await AuditLog.findById(req.params.id)
      .populate('user', 'firstName lastName email role');

    if (!log) {
      return res.status(404).json({
        success: false,
        error: 'Audit log not found'
      });
    }

    res.json({
      success: true,
      data: { log }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


