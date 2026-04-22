const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

async function checkUser() {
    try {
        await mongoose.connect(connectionString);
        console.log('Connected to DB');
        const email = 'vijayrikka0@gmail.com';
        const user = await User.findOne({ email });
        if (user) {
            console.log('User found:');
            console.log('Email:', user.email);
            console.log('Password in DB:', user.password);
        } else {
            console.log('User NOT found in DB');
        }
        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkUser();
