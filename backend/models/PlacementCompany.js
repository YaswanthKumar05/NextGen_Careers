const mongoose = require('mongoose');

const placementCompanySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    type: {
        type: String,
        enum: ['Service', 'Product', 'Consulting', 'Semiconductor/SW', 'GPU/AI', 'Hardware/Comm', 'Electronics', 'Automobile', 'Construction'],
        required: true
    },
    tier: {
        type: String,
        enum: ['High', 'Medium', 'Low'],
        default: 'Medium'
    },
    category: {
        type: String,
        enum: ['it', 'non-it', 'core'],
        required: true
    },
    branch: {
        type: [String],
        enum: ['CSE', 'ECE', 'MECH', 'CIVIL'],
        required: true
    },
    recruitmentPattern: {
        type: [String],
        required: true
    },
    averageRating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    totalReviews: {
        type: Number,
        default: 0
    },
    packageOffered: {
        type: String,
        default: 'Competitive'
    },
    ctc: {
        type: String,
        default: 'Not Specified'
    },
    description: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Index for efficient querying
placementCompanySchema.index({ category: 1, branch: 1 });
placementCompanySchema.index({ tier: 1 });

module.exports = mongoose.model('PlacementCompany', placementCompanySchema);
