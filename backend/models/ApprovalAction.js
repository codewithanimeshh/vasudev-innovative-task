const mongoose = require('mongoose');

const ApprovalActionSchema = new mongoose.Schema({
  request: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Request',
    required: true
  },
  approver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    enum: ['approved', 'rejected'],
    required: true
  },
  comment: {
    type: String,
    trim: true
  },
  previousState: {
    type: String,
    required: true
  },
  newState: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Indexes
ApprovalActionSchema.index({ request: 1 });
ApprovalActionSchema.index({ approver: 1 });

module.exports = mongoose.model('ApprovalAction', ApprovalActionSchema);


