const Request = require('../models/Request');

/**
 * Valid state transitions
 */
const VALID_TRANSITIONS = {
  DRAFT: ['SUBMITTED', 'CANCELLED'],
  SUBMITTED: ['PENDING_APPROVAL', 'CANCELLED'],
  PENDING_APPROVAL: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: [], // Terminal state
  REJECTED: [], // Terminal state
  CANCELLED: [] // Terminal state
};

/**
 * Validate state transition
 * @param {String} currentState - Current state
 * @param {String} newState - Desired new state
 * @param {String} userRole - User's role
 * @returns {Object} { valid: Boolean, error: String }
 */
const validateTransition = (currentState, newState, userRole) => {
  // Check if transition is valid
  const allowedStates = VALID_TRANSITIONS[currentState];
  if (!allowedStates || !allowedStates.includes(newState)) {
    return {
      valid: false,
      error: `Invalid transition from ${currentState} to ${newState}`
    };
  }

  // Role-based validation
  if (newState === 'SUBMITTED' && userRole !== 'EMPLOYEE') {
    return {
      valid: false,
      error: 'Only employees can submit requests'
    };
  }

  if ((newState === 'APPROVED' || newState === 'REJECTED') && userRole === 'EMPLOYEE') {
    return {
      valid: false,
      error: 'Employees cannot approve or reject requests'
    };
  }

  // Cannot cancel after approval/rejection
  if (currentState === 'APPROVED' || currentState === 'REJECTED') {
    return {
      valid: false,
      error: 'Cannot modify request after approval/rejection'
    };
  }

  return { valid: true };
};

/**
 * Check if request can be edited
 * @param {String} state - Current state
 * @returns {Boolean}
 */
const canEdit = (state) => {
  return state === 'DRAFT';
};

/**
 * Check if request can be deleted
 * @param {String} state - Current state
 * @returns {Boolean}
 */
const canDelete = (state) => {
  return state === 'DRAFT' || state === 'SUBMITTED';
};

module.exports = {
  validateTransition,
  canEdit,
  canDelete,
  VALID_TRANSITIONS
};


