const express = require('express');
const taskController = require('../controllers/taskController');
const router = express.Router();

// Route for assigning a new task (POST to create)
router.post('/assign', taskController.assignTask);

// Route for marking a task complete and logging hours (PUT to update)
// :id is the taskId
router.put('/:id/complete', taskController.completeTaskAndLogHours);

// Route for generating the impact report (GET to retrieve data)
router.get('/report/impact', taskController.generateImpactReport);


module.exports = router;