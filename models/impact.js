const mongoose = require('mongoose');

const impactSchema = new mongoose.Schema({
    project: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    metrics: {
        volunteersEngaged: Number,
        hoursContributed: Number,
        beneficiariesReached: Number
    },
    outcomes: [{
        description: String,
        achieved: Boolean
    }],
    reportDate: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Impact', impactSchema);