const mongoose = require('mongoose');

const certificationSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    name: { 
        type: String, 
        required: true 
    },
    data: { 
        type: String, // Store Base64 data for now
        required: true 
    },
    type: { 
        type: String, 
        required: true 
    },
    size: { 
        type: String, 
        required: true 
    },
    date: { 
        type: String, 
        required: true 
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

module.exports = mongoose.model('Certification', certificationSchema);
