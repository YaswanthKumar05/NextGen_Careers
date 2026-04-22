const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    module: {
        type: String,
        required: true,
        enum: [
            'Arithmetic Ability', 'Quantitative Aptitude', 'Data Interpretation', 'Number System', 'Probability',
            'Logical Reasoning', 'Verbal Reasoning', 'Non Verbal Reasoning', 'Verbal Ability',
            'C Programming', 'Java', 'Python', 'DBMS', 'Operating System', 'Networking',
            'HR Interview', 'Technical Interview', 'Technical MCQs', 'Group Discussion', 'Case Study', 'Placement Papers'
        ]
    },
    company: {
        type: String,
        required: true,
        index: true
    },
    category: {
        type: String,
        enum: ['it', 'non-it', 'core'],
        required: true
    },
    difficulty: {
        type: String,
        enum: ['Easy', 'Medium', 'Hard'],
        default: 'Medium'
    },
    question: {
        type: String,
        required: true
    },
    options: {
        type: [String],
        required: true,
        validate: {
            validator: function(v) {
                return v.length === 4;
            },
            message: 'Question must have exactly 4 options'
        }
    },
    answer: {
        type: String,
        required: true
    },
    explanation: {
        type: String,
        required: true
    },
    topic: String,
    tags: [String],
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
questionSchema.index({ module: 1, company: 1, category: 1 });

module.exports = mongoose.model('Question', questionSchema);
