const ApprovalFlow = require('../models/ApprovalFlow');
const User = require('../models/User');

/**
 * Determine the appropriate approval flow for a request
 * @param {String} requestType - Type of request (Leave, Expense, Access)
 * @param {Object} requestData - Request data (e.g., { amount: 6000 })
 * @returns {Promise<Object>} Approval flow configuration
 */
const determineApprovalFlow = async (requestType, requestData = {}) => {
  // Find all active approval flows for this request type
  const flows = await ApprovalFlow.find({
    requestType,
    isActive: true
  }).sort({ createdAt: -1 });

  if (flows.length === 0) {
    // Default flow: Manager approval only
    return {
      approvers: [{ role: 'MANAGER', order: 1, isRequired: true }]
    };
  }

  // Evaluate conditions to find matching flow
  for (const flow of flows) {
    if (evaluateConditions(flow.conditions, requestData)) {
      return flow;
    }
  }

  // Return first flow if no conditions match (or default)
  return flows[0] || {
    approvers: [{ role: 'MANAGER', order: 1, isRequired: true }]
  };
};

/**
 * Evaluate conditions against request data
 * @param {Object} conditions - Conditions object
 * @param {Object} requestData - Request data
 * @returns {Boolean}
 */
const evaluateConditions = (conditions, requestData) => {
  if (!conditions || Object.keys(conditions).length === 0) {
    return true; // No conditions means always match
  }

  for (const [key, value] of Object.entries(conditions)) {
    if (key === 'amount') {
      if (value.$gt && requestData.amount <= value.$gt) {
        return false;
      }
      if (value.$lte && requestData.amount > value.$lte) {
        return false;
      }
    }
    // Add more condition evaluations as needed
  }

  return true;
};

/**
 * Get the next approver for a request
 * @param {Object} approvalFlow - Approval flow configuration
 * @param {Array} approvalHistory - Existing approval history
 * @param {Object} request - Request object
 * @returns {Promise<Object|null>} Next approver user or null
 */
const getNextApprover = async (approvalFlow, approvalHistory = [], request) => {
  if (!approvalFlow || !approvalFlow.approvers || approvalFlow.approvers.length === 0) {
    return null;
  }

  // Sort approvers by order
  const sortedApprovers = [...approvalFlow.approvers].sort((a, b) => a.order - b.order);

  // Get approved approver IDs from history
  const approvedApproverIds = approvalHistory
    .filter(h => h.action === 'approved')
    .map(h => h.approver?.toString() || h.approver);

  // Find next required approver that hasn't approved yet
  for (const approverConfig of sortedApprovers) {
    // Check if this order has been approved
    // We need to check if any approver of this role/order has approved
    let hasApprovedAtThisOrder = false;
    
    // Get all users with this role who could be approvers
    let potentialApprovers = [];
    if (approverConfig.role === 'MANAGER') {
      // Get the request creator's manager first
      const creator = await User.findById(request.createdBy);
      if (creator && creator.managerId) {
        const manager = await User.findById(creator.managerId);
        if (manager && manager.role === 'MANAGER' && !manager.deletedAt) {
          potentialApprovers.push(manager);
        }
      }
      // Also get other managers if needed
      const otherManagers = await User.find({ 
        role: 'MANAGER', 
        deletedAt: null,
        _id: { $nin: potentialApprovers.map(m => m._id) }
      });
      potentialApprovers = [...potentialApprovers, ...otherManagers];
    } else if (approverConfig.role === 'ADMIN') {
      potentialApprovers = await User.find({ role: 'ADMIN', deletedAt: null });
    } else if (approverConfig.role === 'FINANCE') {
      // Finance role - use ADMIN for now
      potentialApprovers = await User.find({ role: 'ADMIN', deletedAt: null });
    }

    // Check if any of these potential approvers have already approved
    for (const approver of potentialApprovers) {
      if (approvedApproverIds.includes(approver._id.toString())) {
        hasApprovedAtThisOrder = true;
        break;
      }
    }

    // If this order hasn't been approved and is required, return the first potential approver
    if (!hasApprovedAtThisOrder && approverConfig.isRequired) {
      if (potentialApprovers.length > 0) {
        return potentialApprovers[0];
      }
    }
  }

  return null; // No more approvers needed
};

/**
 * Check if all required approvals are complete
 * @param {Object} approvalFlow - Approval flow configuration
 * @param {Array} approvalHistory - Existing approval history
 * @returns {Boolean}
 */
const areAllApprovalsComplete = async (approvalFlow, approvalHistory, request) => {
  if (!approvalFlow || !approvalFlow.approvers) {
    return true; // No approvals needed
  }

  const requiredApprovers = approvalFlow.approvers.filter(a => a.isRequired);
  const approvedHistory = approvalHistory.filter(h => h.action === 'approved');
  
  // Count unique approver orders that have been approved
  const approvedOrders = new Set();
  
  for (const historyItem of approvedHistory) {
    // Find which approver config this matches
    for (const approverConfig of approvalFlow.approvers) {
      // Get potential approvers for this role
      let potentialApprovers = [];
      if (approverConfig.role === 'MANAGER') {
        const creator = await User.findById(request.createdBy);
        if (creator && creator.managerId) {
          const manager = await User.findById(creator.managerId);
          if (manager) potentialApprovers.push(manager);
        }
        const managers = await User.find({ role: 'MANAGER', deletedAt: null });
        potentialApprovers = [...potentialApprovers, ...managers];
      } else if (approverConfig.role === 'ADMIN' || approverConfig.role === 'FINANCE') {
        potentialApprovers = await User.find({ role: 'ADMIN', deletedAt: null });
      }
      
      // Check if the approver in history matches this config
      const approverId = historyItem.approver?.toString() || historyItem.approver;
      if (potentialApprovers.some(pa => pa._id.toString() === approverId)) {
        approvedOrders.add(approverConfig.order);
        break;
      }
    }
  }

  return approvedOrders.size >= requiredApprovers.length;
};

module.exports = {
  determineApprovalFlow,
  getNextApprover,
  areAllApprovalsComplete,
  evaluateConditions
};

