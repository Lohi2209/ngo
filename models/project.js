const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['planning', 'active', 'completed'],
        default: 'planning'
    },
    // Skills required for volunteers on this project
    requiredSkills: {
        type: [String],
        default: []
    },
    // Total number of volunteers needed
    volunteersNeeded: {
        type: Number,
        default: 1,
        min: 1
    },
    // Priority for staffing
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    // Daily metrics roll-up
    hoursWorked: {
        type: Number,
        default: 0,
        min: 0
    },
    peopleHelped: {
        type: Number,
        default: 0,
        min: 0
    },
    volunteers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Volunteer'
    }],
    startDate: Date,
    endDate: Date
}, {
    timestamps: true
});

module.exports = mongoose.model('Project', projectSchema);