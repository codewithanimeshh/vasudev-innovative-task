const mongoose = require('mongoose');

const ApprovalFlowSchema = new mongoose.Schema({
  requestType: {
    type: String,
    enum: ['Leave', 'Expense', 'Access'],
    required: true
  },
  conditions: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
    // Example: { amount: { $gt: 5000 } } for expense > 5000
  },
  approvers: [{
    role: {
      type: String,
      enum: ['MANAGER', 'ADMIN', 'FINANCE'],
      required: true
    },
    order: {
      type: Number,
      required: true
    },
    isRequired: {
      type: Boolean,
      default: true
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient lookup
ApprovalFlowSchema.index({ requestType: 1, isActive: 1 });

module.exports = mongoose.model('ApprovalFlow', ApprovalFlowSchema);


