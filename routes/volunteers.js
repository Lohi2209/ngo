const express = require('express');
const router = express.Router();
const Volunteer = require('../models/volunteer');

// Get all volunteers
router.get('/', async (req, res, next) => {
    try {
        const volunteers = await Volunteer.find();
        res.render('volunteers', { 
            title: 'Volunteers List',
            message: 'Manage your volunteers',
            volunteers: volunteers 
        });
    } catch (err) {
        next(err);
    }
});

// Show add volunteer form
router.get('/new', (req, res) => {
    res.render('volunteer-form', { 
        title: 'Add New Volunteer',
        error: null,
        data: {}
    });
});

// Add new volunteer (POST handler)
router.post('/', async (req, res, next) => {
    try {
        const existingVolunteer = await Volunteer.findOne({ email: req.body.email });
        if (existingVolunteer) {
            return res.render('volunteer-form', {
                title: 'Add New Volunteer',
                error: 'A volunteer with this email already exists',
                data: req.body  // Preserve form data
            });
        }

        const volunteer = new Volunteer({
            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone,
            skills: req.body.skills ? req.body.skills.split(',').map(s => s.trim()) : [],
            availability: req.body.availability
        });

        await volunteer.save();
        res.redirect('/volunteers');
    } catch (err) {
        res.render('volunteer-form', {
            title: 'Add New Volunteer',
            error: 'Error registering volunteer: ' + err.message,
            data: req.body  // Preserve form data
        });
    }
});

module.exports = router;
// Quick JSON list of volunteers with IDs (helper for API testing)
router.get('/json', async (req, res, next) => {
    try {
        const volunteers = await Volunteer.find({}, { name: 1, email: 1 });
        res.json(volunteers);
    } catch (err) {
        next(err);
    }
});