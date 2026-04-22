const mongoose = require('mongoose');
const User = require('./models/User');
const Admin = require('./models/Admin');
require('dotenv').config();

const connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

async function checkUser() {
    try {
        await mongoose.connect(connectionString);
        console.log('Connected to DB');
        const email = 'vijayrikka0@gmail.com';

        const user = await User.findOne({ email });
        if (user) {
            console.log('User found in User model:');
            console.log('Email:', user.email);
            console.log('Password in DB:', user.password);
        } else {
            console.log('User NOT found in User model');
        }

        const admin = await Admin.findOne({ email });
        if (admin) {
            console.log('User found in Admin model:');
            console.log('Email:', admin.email);
            // Admin password is hashed, so we can't show it but we know it's there
            console.log('Password in DB (hashed): [REDACTED]');
        } else {
            console.log('User NOT found in Admin model');
        }

        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkUser();
