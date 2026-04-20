/**
 * Seed script to create the initial super-admin account
 * Usage: npm run seed:admin
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const existing = await User.findOne({ role: 'super-admin' });
    if (existing) {
      console.log('Super admin already exists:', existing.email);
      process.exit(0);
    }

    const admin = await User.create({
      email: 'admin@iplauction.com',
      passwordHash: 'Admin@123456',
      username: 'SuperAdmin',
      role: 'super-admin',
      isActive: true
    });

    console.log('✅ Super admin created successfully!');
    console.log('   Email:', admin.email);
    console.log('   Password: Admin@123456');
    console.log('   Role:', admin.role);
    console.log('\n⚠️  CHANGE THIS PASSWORD IMMEDIATELY AFTER FIRST LOGIN!');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
