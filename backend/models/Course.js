const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    platform: { type: String, required: true },
    url: { type: String, required: true },
    category: { type: String }, // e.g., 'Web Development', 'AI/ML'
    branch: [{ type: String }], // Array of branches like ['CSE', 'ECE']
    skillLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    description: { type: String },
    type: { type: String, default: 'Course' }, // 'Course', 'Specialization', 'Certificate'
    badgeColor: { type: String, default: 'indigo' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Course', courseSchema);
