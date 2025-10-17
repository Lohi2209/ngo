const express = require('express');
const router = express.Router();
const Task = require('../models/task');
const Volunteer = require('../models/volunteer');

// Get all tasks
router.get('/', async (req, res, next) => {
    try {
        const tasks = await Task.find().populate('assignedTo');
        res.render('tasks', { 
            title: 'Task Management',
            tasks: tasks 
        });
    } catch (err) {
        next(err);
    }
});

// Quick JSON list of tasks with IDs (helper for API testing)
router.get('/json', async (req, res, next) => {
    try {
        const tasks = await Task.find({}, { title: 1, assignedTo: 1 });
        res.json(tasks);
    } catch (err) {
        next(err);
    }
});

// Assign task to volunteer
router.post('/assign/:taskId/:volunteerId', async (req, res, next) => {
    try {
        const task = await Task.findByIdAndUpdate(
            req.params.taskId,
            { 
                assignedTo: req.params.volunteerId,
                status: 'In-Progress'
            },
            { new: true }
        );
        res.redirect('/tasks');
    } catch (err) {
        next(err);
    }
});

// Mark task as completed and log impact metrics
router.post('/:id/complete', async (req, res, next) => {
    try {
        console.log('[POST] /tasks/%s/complete body=%j', req.params.id, req.body);
        const { hoursContributed, peopleHelped, resourcesDistributed, impactComments } = req.body;

        await Task.findByIdAndUpdate(
            req.params.id,
            {
                status: 'Completed',
                hoursContributed: Number(hoursContributed) || 0,
                peopleHelped: Number(peopleHelped) || 0,
                resourcesDistributed: Number(resourcesDistributed) || 0,
                impactComments: impactComments || undefined,
                completedOn: new Date()
            }
        );
        res.redirect('/tasks');
    } catch (err) {
        console.error('Error completing task %s: %s', req.params.id, err && err.message);
        next(err);
    }
});

module.exports = router;