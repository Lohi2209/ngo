const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    // --- Assignment & Core Details ---
    title: {
        type: String,
        required: true,
        trim: true // Ensures no leading/trailing whitespace
    },
    description: {
        type: String,
        required: true // Making description required is usually a good idea
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Volunteer',
        required: true // A task must be assigned to someone
    },
    
    // --- Tracking Status & Dates ---
    status: {
        type: String,
        enum: ['Assigned', 'In-Progress', 'Completed', 'Cancelled'], // Updated values
        default: 'Assigned'
    },
    startDate: {
        type: Date,
        required: true // A task should have a planned start date
    },
    dueDate: { // Using 'dueDate' instead of 'endDate' for clarity
        type: Date
    },
    completedOn: {
        type: Date,
        // Will be set when status changes to 'Completed'
    },

    // --- Volunteer Contribution & Impact ---
    hoursContributed: { // Renamed from hoursLogged
        type: Number,
        default: 0,
        min: 0
    },
    peopleHelped: { // Moved impact fields to the root level
        type: Number,
        default: 0,
        min: 0
    },
    resourcesDistributed: {
        type: Number,
        default: 0,
        min: 0
    },
    impactComments: { // Renamed 'comments' to clarify its purpose
        type: String
    },
    
    // --- Metadata ---
    requiredSkills: [String],

}, {
    // Automatically manage createdAt and updatedAt fields
    timestamps: true 
});

module.exports = mongoose.model('Task', taskSchema);