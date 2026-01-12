const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');

dotenv.config();

const createTestUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/workflow_db');

    console.log('Creating test users...\n');

    // Create Admin user
    const adminExists = await User.findOne({ email: 'admin@test.com', deletedAt: null });
    if (!adminExists) {
      const admin = await User.create({
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@test.com',
        password: 'admin123',
        role: 'ADMIN'
      });
      console.log('✅ Admin created:');
      console.log('   Email: admin@test.com');
      console.log('   Password: admin123');
      console.log('   Role: ADMIN\n');
    } else {
      console.log('⚠️  Admin already exists (admin@test.com)\n');
    }

    // Create Manager user
    const managerExists = await User.findOne({ email: 'manager@test.com', deletedAt: null });
    if (!managerExists) {
      const manager = await User.create({
        firstName: 'Sarah',
        lastName: 'Manager',
        email: 'manager@test.com',
        password: 'manager123',
        role: 'MANAGER'
      });
      console.log('✅ Manager created:');
      console.log('   Email: manager@test.com');
      console.log('   Password: manager123');
      console.log('   Role: MANAGER\n');
    } else {
      console.log('⚠️  Manager already exists (manager@test.com)\n');
    }

    // Create Employee user (with manager assigned)
    const employeeExists = await User.findOne({ email: 'employee@test.com', deletedAt: null });
    if (!employeeExists) {
      const manager = await User.findOne({ email: 'manager@test.com', deletedAt: null });
      const employee = await User.create({
        firstName: 'John',
        lastName: 'Employee',
        email: 'employee@test.com',
        password: 'employee123',
        role: 'EMPLOYEE',
        managerId: manager ? manager._id : null
      });
      console.log('✅ Employee created:');
      console.log('   Email: employee@test.com');
      console.log('   Password: employee123');
      console.log('   Role: EMPLOYEE');
      console.log('   Manager: ' + (manager ? 'Sarah Manager' : 'None') + '\n');
    } else {
      console.log('⚠️  Employee already exists (employee@test.com)\n');
    }

    console.log('========================================');
    console.log('Test Users Summary:');
    console.log('========================================');
    console.log('1. ADMIN:');
    console.log('   Email: admin@test.com');
    console.log('   Password: admin123');
    console.log('   Can: Manage all users, view audit logs, approve requests\n');
    
    console.log('2. MANAGER:');
    console.log('   Email: manager@test.com');
    console.log('   Password: manager123');
    console.log('   Can: View assigned employees, approve requests\n');
    
    console.log('3. EMPLOYEE:');
    console.log('   Email: employee@test.com');
    console.log('   Password: employee123');
    console.log('   Can: Create requests, view own requests\n');
    
    console.log('========================================');
    console.log('Login Steps:');
    console.log('========================================');
    console.log('1. Go to: http://localhost:3000/login');
    console.log('2. Use any of the above credentials');
    console.log('3. Start testing the workflow!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test users:', error);
    process.exit(1);
  }
};

createTestUsers();


