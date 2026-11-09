const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

const email = process.env.ADMIN_EMAIL || process.argv[2];
const password = process.env.ADMIN_PASSWORD || process.argv[3];

if (!email || !password) {
  console.error('❌ Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables (or CLI arguments) are required.');
  console.error('Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/create-admin.js');
  console.error('   or: node scripts/create-admin.js <email> <password>');
  process.exit(1);
}

const createAdmin = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/clothes-rental');
    
    // Check if admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
      process.exit(0);
    }
    
    // Create admin user
    const adminUser = new User({
      firstName: 'Admin',
      lastName: 'User',
      email: email,
      password: password, // This will be hashed
      phone: '+1234567890',
      role: 'admin',
      isVerified: true
    });
    
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log(`📧 Email: ${email}`);
    console.log('🔑 Password: [PROTECTED]');
    console.log('🌐 Login at: http://localhost:3000/login');
    console.log('📊 Admin Dashboard: http://localhost:3000/dashboard');
    
  } catch (error) {
    console.error('❌ Error creating admin:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
