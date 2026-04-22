const mongoose = require('mongoose');
const User = require('./backend/models/User');
require('dotenv').config();

const connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

async function listUsers() {
    try {
        await mongoose.connect(connectionString);
        console.log('Connected to DB');
        const users = await User.find({}).limit(5);
        if (users.length > 0) {
            users.forEach(u => {
                console.log(`- ${u.fullName} (${u.email}) | Career: ${u.careerGoal} | Branch: ${u.branch}`);
            });
        } else {
            console.log('No users found in DB');
        }
        await mongoose.connection.close();
    } catch (err) {
        console.error('Error:', err);
    }
}

listUsers();
