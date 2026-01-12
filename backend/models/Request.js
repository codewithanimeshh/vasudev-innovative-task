const mongoose = require('mongoose');

const RequestSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Leave', 'Expense', 'Access'],
    required: [true, 'Request type is required']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  state: {
    type: String,
    enum: ['DRAFT', 'SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED'],
    default: 'DRAFT'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    default: 0,
    min: 0
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  currentApprover: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  approvalFlow: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ApprovalFlow',
    default: null
  },
  approvalHistory: [{
    approver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    action: {
      type: String,
      enum: ['approved', 'rejected']
    },
    comment: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes
RequestSchema.index({ createdBy: 1, state: 1 });
RequestSchema.index({ currentApprover: 1, state: 1 });

// Soft delete
RequestSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Request', RequestSchema);


