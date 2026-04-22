const mongoose = require('mongoose');
const User = require('./backend/models/User');
require('dotenv').config();

const connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

async function checkUser() {
    try {
        await mongoose.connect(connectionString);
        console.log('Connected to DB');
        const email = '22nu1a0591@nsrit.edu.in';
        const user = await User.findOne({ email });
        if (user) {
            console.log('User found:');
            console.log('Email:', user.email);
            console.log('Password:', user.password);
            console.log('Career:', user.careerGoal);
        } else {
            console.log('User NOT found in DB');
        }
        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkUser();
