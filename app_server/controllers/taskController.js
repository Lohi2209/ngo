const Task = require('../models/Task');

// 1. Controller for Task Assignment (Admin Action)
exports.assignTask = async (req, res) => {
    try {
        const { volunteerId, title, description, dueDate } = req.body;
        
        // Input validation (Business Logic)
        if (!volunteerId || !title || !description) {
            return res.status(400).json({ msg: 'Missing required fields for task assignment.' });
        }

        const newTask = new Task({
            volunteer: volunteerId,
            title,
            description,
            dueDate,
            status: 'Assigned',
        });

        // Use the Model to save to the database
        const task = await newTask.save();
        res.status(201).json(task);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during task assignment');
    }
};

// 2. Controller for Logging Task Completion and Hours (Volunteer Action)
exports.completeTaskAndLogHours = async (req, res) => {
    try {
        const taskId = req.params.id;
        const { hoursContributed } = req.body;

        // Input validation (Business Logic)
        if (typeof hoursContributed !== 'number' || hoursContributed <= 0) {
            return res.status(400).json({ msg: 'Hours contributed must be a positive number.' });
        }

        // Use the Model to find and update the record
        const updatedTask = await Task.findByIdAndUpdate(
            taskId,
            { 
                status: 'Completed', 
                hoursContributed: hoursContributed,
                completedDate: new Date()
            },
            { new: true }
        );

        if (!updatedTask) {
            return res.status(404).json({ msg: 'Task not found' });
        }

        res.json(updatedTask);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during task update');
    }
};

// 3. Controller for Impact Reports (Admin/Reporting Action)
exports.generateImpactReport = async (req, res) => {
    try {
        // Use the Model's aggregation capability to calculate totals
        const reportData = await Task.aggregate([
            { $match: { status: 'Completed' } },
            {
                $group: {
                    _id: '$volunteer', // Group by volunteer ID
                    totalHours: { $sum: '$hoursContributed' },
                    tasksCompleted: { $sum: 1 }
                }
            },
            // Join with volunteer details for better reporting (optional but recommended)
            {
                $lookup: { 
                    from: 'volunteers', 
                    localField: '_id',
                    foreignField: '_id',
                    as: 'volunteerDetails'
                }
            },
            { $unwind: '$volunteerDetails' },
            { 
                $project: {
                    _id: 0,
                    volunteerName: '$volunteerDetails.name',
                    totalHours: 1,
                    tasksCompleted: 1
                }
            }
        ]);
        
        // The controller sends the structured data to the client (View will render this)
        res.json(reportData);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error during report generation');
    }
};