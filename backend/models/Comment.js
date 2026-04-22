const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: { type: String, required: true },
    targetId: { type: String, required: true },
    targetType: { type: String, required: true, enum: ['Course', 'Placement', 'Resume', 'AI', 'General', 'Module'] },
    text: { type: String, required: true },
    topic: { type: String, default: 'General' },
    rating: { type: Number, min: 1, max: 5 },// Optional rating associated with comment
    likes: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

// Index for efficient queries
commentSchema.index({ targetId: 1, targetType: 1 });
commentSchema.index({ userId: 1 });
commentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Comment', commentSchema);
