const express = require('express');
const mongoose = require('mongoose');
const { body, query, param } = require('express-validator');
const Request = require('../models/Request');
const ApprovalFlow = require('../models/ApprovalFlow');
const ApprovalAction = require('../models/ApprovalAction');
const { protect, authorize } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLogger');
const { determineApprovalFlow, getNextApprover, areAllApprovalsComplete } = require('../services/approvalFlowService');
const { validateTransition, canEdit, canDelete } = require('../services/stateTransitionService');
const validate = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

// @route   GET /api/requests
// @desc    Get all requests (with RBAC)
// @access  Private
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('state').optional().isIn(['DRAFT', 'SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED']),
  query('type').optional().isIn(['Leave', 'Expense', 'Access'])
], validate, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    let query = { deletedAt: null };

    // RBAC: Employees see only their requests
    if (req.user.role === 'EMPLOYEE') {
      query.createdBy = req.user._id;
    } else if (req.user.role === 'MANAGER') {
      // Managers see requests from their employees or where they are the approver
      query.$or = [
        { createdBy: { $in: await mongoose.model('User').find({ managerId: req.user._id }).distinct('_id') } },
        { currentApprover: req.user._id }
      ];
    }
    // Admin sees all

    // Apply filters
    if (req.query.state) {
      query.state = req.query.state;
    }
    if (req.query.type) {
      query.type = req.query.type;
    }

    const requests = await Request.find(query)
      .populate('createdBy', 'firstName lastName email')
      .populate('currentApprover', 'firstName lastName email')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Request.countDocuments(query);

    res.json({
      success: true,
      data: {
        requests,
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

// @route   GET /api/requests/:id
// @desc    Get request by ID
// @access  Private
router.get('/:id', async (req, res, next) => {
  try {
    let query = { _id: req.params.id, deletedAt: null };

    const request = await Request.findOne(query)
      .populate('createdBy', 'firstName lastName email')
      .populate('currentApprover', 'firstName lastName email')
      .populate('approvalHistory.approver', 'firstName lastName email');

    if (!request) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    // RBAC: Check access
    if (req.user.role === 'EMPLOYEE' && request.createdBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { request }
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/requests
// @desc    Create request
// @access  Private
router.post('/', [
  body('type').isIn(['Leave', 'Expense', 'Access']).withMessage('Invalid request type'),
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('amount').optional().isFloat({ min: 0 }),
  body('startDate').optional().isISO8601(),
  body('endDate').optional().isISO8601()
], validate, async (req, res, next) => {
  try {
    const requestData = {
      type: req.body.type,
      title: req.body.title,
      description: req.body.description,
      amount: req.body.amount || 0,
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      createdBy: req.user._id,
      state: 'DRAFT'
    };

    const request = await Request.create(requestData);

    // Audit log
    await createAuditLog(req.user._id, 'CREATE_REQUEST', 'Request', request._id, null, request.toObject(), {}, req);

    res.status(201).json({
      success: true,
      data: { request }
    });
  } catch (error) {
    next(error);
  }
});

// @route   PUT /api/requests/:id
// @desc    Update request (only in DRAFT state)
// @access  Private
router.put('/:id', [
  body('title').optional().trim().notEmpty(),
  body('description').optional().trim().notEmpty(),
  body('amount').optional().isFloat({ min: 0 }),
  body('startDate').optional().isISO8601(),
  body('endDate').optional().isISO8601()
], validate, async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request || request.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    // RBAC: Only creator can edit
    if (request.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Can only edit in DRAFT state
    if (!canEdit(request.state)) {
      return res.status(400).json({
        success: false,
        error: 'Request can only be edited in DRAFT state'
      });
    }

    const previousState = request.toObject();

    // Update request
    Object.assign(request, req.body);
    await request.save();

    // Audit log
    await createAuditLog(req.user._id, 'UPDATE_REQUEST', 'Request', request._id, previousState, request.toObject(), {}, req);

    res.json({
      success: true,
      data: { request }
    });
  } catch (error) {
    next(error);
  }
});

// @route   DELETE /api/requests/:id
// @desc    Soft delete request (only before SUBMITTED)
// @access  Private
router.delete('/:id', async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request || request.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    // RBAC: Only creator can delete
    if (request.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Can only delete before SUBMITTED
    if (!canDelete(request.state)) {
      return res.status(400).json({
        success: false,
        error: 'Request can only be deleted before submission'
      });
    }

    const previousState = request.toObject();
    await request.softDelete();

    // Audit log
    await createAuditLog(req.user._id, 'DELETE_REQUEST', 'Request', request._id, previousState, null, {}, req);

    res.json({
      success: true,
      message: 'Request deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/requests/:id/transition
// @desc    State transition (with validation)
// @access  Private
router.post('/:id/transition', [
  body('newState').isIn(['DRAFT', 'SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED']).withMessage('Invalid state'),
  body('comment').optional().trim()
], validate, async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request || request.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    const { newState, comment } = req.body;

    // Validate transition
    const validation = validateTransition(request.state, newState, req.user.role);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error
      });
    }

    // Use transaction for atomic state change
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const previousState = request.state;
      request.state = newState;

      // If submitting, determine approval flow and set approver
      if (newState === 'SUBMITTED') {
        const approvalFlow = await determineApprovalFlow(request.type, { amount: request.amount });
        request.approvalFlow = approvalFlow._id || null;
        
        const nextApprover = await getNextApprover(approvalFlow, request.approvalHistory, request);
        if (nextApprover) {
          request.currentApprover = nextApprover._id;
          request.state = 'PENDING_APPROVAL';
        }
      }

      await request.save({ session });

      // Audit log
      await createAuditLog(
        req.user._id,
        'STATE_TRANSITION',
        'Request',
        request._id,
        previousState,
        newState,
        { comment },
        req
      );

      await session.commitTransaction();

      res.json({
        success: true,
        data: { request }
      });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/requests/:id/approve
// @desc    Approve request
// @access  Private
router.post('/:id/approve', [
  body('comment').optional().trim()
], validate, async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id).populate('approvalFlow');

    if (!request || request.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    // Check if user is the current approver
    if (!request.currentApprover || request.currentApprover.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to approve this request'
      });
    }

    // Check if request is in pending approval state
    if (request.state !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        success: false,
        error: 'Request is not in pending approval state'
      });
    }

    // Use transaction for atomic approval
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const previousState = request.state;

      // Add to approval history
      request.approvalHistory.push({
        approver: req.user._id,
        action: 'approved',
        comment: req.body.comment || '',
        timestamp: new Date()
      });

      // Check if all approvals are complete
      const approvalFlow = request.approvalFlow ? await ApprovalFlow.findById(request.approvalFlow) : null;
      const allComplete = await areAllApprovalsComplete(approvalFlow, request.approvalHistory, request);

      if (allComplete) {
        request.state = 'APPROVED';
        request.currentApprover = null;
      } else {
        // Get next approver
        const nextApprover = await getNextApprover(approvalFlow, request.approvalHistory, request);
        if (nextApprover) {
          request.currentApprover = nextApprover._id;
          // Keep state as PENDING_APPROVAL
        } else {
          // No more approvers, approve
          request.state = 'APPROVED';
          request.currentApprover = null;
        }
      }

      await request.save({ session });

      // Create approval action record
      await ApprovalAction.create([{
        request: request._id,
        approver: req.user._id,
        action: 'approved',
        comment: req.body.comment || '',
        previousState,
        newState: request.state
      }], { session });

      // Audit log
      await createAuditLog(
        req.user._id,
        'APPROVE_REQUEST',
        'Request',
        request._id,
        previousState,
        request.state,
        { comment: req.body.comment },
        req
      );

      await session.commitTransaction();

      res.json({
        success: true,
        data: { request }
      });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    next(error);
  }
});

// @route   POST /api/requests/:id/reject
// @desc    Reject request
// @access  Private
router.post('/:id/reject', [
  body('comment').trim().notEmpty().withMessage('Rejection comment is required')
], validate, async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request || request.deletedAt) {
      return res.status(404).json({
        success: false,
        error: 'Request not found'
      });
    }

    // Check if user is the current approver
    if (!request.currentApprover || request.currentApprover.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to reject this request'
      });
    }

    // Check if request is in pending approval state
    if (request.state !== 'PENDING_APPROVAL') {
      return res.status(400).json({
        success: false,
        error: 'Request is not in pending approval state'
      });
    }

    // Use transaction for atomic rejection
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const previousState = request.state;

      // Add to approval history
      request.approvalHistory.push({
        approver: req.user._id,
        action: 'rejected',
        comment: req.body.comment,
        timestamp: new Date()
      });

      request.state = 'REJECTED';
      request.currentApprover = null;

      await request.save({ session });

      // Create approval action record
      await ApprovalAction.create([{
        request: request._id,
        approver: req.user._id,
        action: 'rejected',
        comment: req.body.comment,
        previousState,
        newState: 'REJECTED'
      }], { session });

      // Audit log
      await createAuditLog(
        req.user._id,
        'REJECT_REQUEST',
        'Request',
        request._id,
        previousState,
        'REJECTED',
        { comment: req.body.comment },
        req
      );

      await session.commitTransaction();

      res.json({
        success: true,
        data: { request }
      });
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;

