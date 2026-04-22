const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    academicYear: { type: String, required: true },
    branch: { type: String, required: true },
    careerGoal: { type: String, required: true },
    skillLevel: { type: String, default: 'Not Assessed' }, // Not Assessed, Beginner, Intermediate, Advanced
    surveyScore: { type: Number, default: 0 },
    enrolledCourses: [{
        title: { type: String },
        platform: { type: String },
        status: { type: String, default: 'Started' }, // Started, In Progress, Completed
        progress: { type: Number, default: 0 },
        url: { type: String }
    }],
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
