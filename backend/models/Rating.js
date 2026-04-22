const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetId: { type: String, required: true },
    targetType: { type: String, required: true, enum: ['Course', 'Placement', 'Resume', 'AI', 'General', 'Module'] },
    rating: { type: Number, required: true, min: 1, max: 5 },
    topic: { type: String, default: 'General' },// e.g., 'UI/UX', 'Performance', etc.
    experience: String, // Additional feedback
    createdAt: { type: Date, default: Date.now }
});

// Index for efficient queries
ratingSchema.index({ targetId: 1, targetType: 1 });
ratingSchema.index({ userId: 1 });

module.exports = mongoose.model('Rating', ratingSchema);
