const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    phone: String,
    skills: [String],
    // Track if a volunteer is currently assigned to a project
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        default: null
    },
    // Quick availability flag to pick volunteers for auto-assignment
    isAvailable: {
        type: Boolean,
        default: true
    },
    availability: {
        type: String,
        enum: ['weekdays', 'weekends', 'both', 'Part-time', 'Full-time', 'Flexible'],
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Volunteer', volunteerSchema);