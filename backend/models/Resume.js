const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    template: { type: String, default: 'tpl-classic' },
    personalDetails: {
        mobile: String,
        pinCode: String,
        city: String,
        state: String,
        country: String,
        address: String,
        summary: String
    },
    education: [{
        degree: String,
        college: String,
        gpa: String,
        year: String
    }],
    experience: [{
        title: String,
        company: String,
        dates: String,
        location: String,
        description: String
    }],
    projects: [{
        title: String,
        tech: String,
        description: String
    }],
    skills: String,
    certifications: [{
        name: String,
        platform: String
    }],
    download_count: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Resume', resumeSchema);
