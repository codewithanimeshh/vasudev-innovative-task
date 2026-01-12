const mongoose = require('mongoose');
const dotenv = require('dotenv');
const ApprovalFlow = require('../models/ApprovalFlow');

dotenv.config();

const seedApprovalFlows = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/workflow_db');

    // Clear existing flows
    await ApprovalFlow.deleteMany({});

    // Seed approval flows
    const flows = [
      {
        requestType: 'Expense',
        conditions: { amount: { $gt: 5000 } },
        approvers: [
          { role: 'MANAGER', order: 1, isRequired: true },
          { role: 'ADMIN', order: 2, isRequired: true } // Finance role represented as ADMIN
        ],
        isActive: true
      },
      {
        requestType: 'Expense',
        conditions: { amount: { $lte: 5000 } },
        approvers: [
          { role: 'MANAGER', order: 1, isRequired: true }
        ],
        isActive: true
      },
      {
        requestType: 'Leave',
        conditions: {},
        approvers: [
          { role: 'MANAGER', order: 1, isRequired: true }
        ],
        isActive: true
      },
      {
        requestType: 'Access',
        conditions: {},
        approvers: [
          { role: 'MANAGER', order: 1, isRequired: true },
          { role: 'ADMIN', order: 2, isRequired: true }
        ],
        isActive: true
      }
    ];

    await ApprovalFlow.insertMany(flows);
    console.log('✅ Approval flows seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding approval flows:', error);
    process.exit(1);
  }
};

seedApprovalFlows();


