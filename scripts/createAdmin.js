const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('../backend/models/Admin');
require('dotenv').config(); // Load from project root .env since we run from root

async function createDefaultAdmin() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers', {});
        console.log('Connected to MongoDB: ', process.env.MONGODB_URI ? 'Cloud URI' : 'Local URI');

        const adminEmail = process.env.ADMIN_EMAIL || 'sricharishma20@gmail.com';
        const existingAdmin = await Admin.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log(`Admin user ${adminEmail} already exists!`);
            process.exit(0);
        }

        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = new Admin({
            email: adminEmail,
            password: hashedPassword,
            role: 'admin'
        });

        await admin.save();
        console.log(`Default admin created successfully! (${adminEmail} / admin123)`);
        process.exit(0);
    } catch (error) {
        console.error('Error creating admin:', error);
        process.exit(1);
    }
}

createDefaultAdmin();
