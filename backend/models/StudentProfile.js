const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fullName: String,
    email: String,
    dob: Date,
    gender: String,
    mobile: String,
    college: String,
    degree: String,
    branch: String,
    graduationYear: String,
    gpa: String,
    programmingLanguages: String,
    technicalSkills: String,
    frameworks: String,
    databases: String,
    certifications: String,
    surveyScore: Number,
    skillLevel: String,
    resumeDownloadCount: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
