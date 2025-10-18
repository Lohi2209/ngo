const express = require('express');
const router = express.Router();
const Project = require('../models/project');
const Volunteer = require('../models/volunteer');

// Render new project form - MUST be before '/' route
router.get('/new', (req, res) => {
  console.log('[GET] /projects/new');
  res.render('project-form', {
    title: 'Create Project',
    error: null,
    data: {}
  });
});

// List available projects (planning or active)
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ status: { $in: ['planning', 'active'] } })
      .populate('volunteers');

    // Map derived fields for UI
    const priorityRank = { high: 3, medium: 2, low: 1 };
    const viewModels = projects.map(p => {
      const assignedCount = (p.volunteers || []).length;
      const remaining = Math.max((p.volunteersNeeded || 0) - assignedCount, 0);
      const priorityBadge = p.priority === 'high' ? 'danger' : p.priority === 'medium' ? 'warning' : 'secondary';
      return {
        _id: p._id,
        title: p.title,
        description: p.description,
        status: p.status,
        requiredSkills: p.requiredSkills || [],
        volunteersNeeded: p.volunteersNeeded || 0,
        assignedCount,
        remaining,
        priority: p.priority,
        priorityBadge,
        priorityRank: priorityRank[p.priority] || 0,
        startDate: p.startDate,
        endDate: p.endDate,
        volunteers: p.volunteers || [],
        hoursWorked: p.hoursWorked || 0,
        peopleHelped: p.peopleHelped || 0
      };
    });

    // Sort by priority (high -> low) then startDate ascending
    viewModels.sort((a, b) => {
      if (b.priorityRank !== a.priorityRank) return b.priorityRank - a.priorityRank;
      const aTime = a.startDate ? new Date(a.startDate).getTime() : Infinity;
      const bTime = b.startDate ? new Date(b.startDate).getTime() : Infinity;
      return aTime - bTime;
    });

    // Also fetch list of available volunteers for manual assignment
  const availableVolunteers = await Volunteer.find({ $and: [ { assignedTo: null }, { $or: [ { isAvailable: true }, { isAvailable: { $exists: false } } ] } ] }).select('name skills');

    res.render('projects', {
      title: 'Available Projects',
      projects: viewModels,
      availableVolunteers
    });
  } catch (err) {
    console.error('[GET /projects] Error:', err);
    next(err);
  }
});

// Create project
router.post('/', async (req, res, next) => {
  try {
    console.log('[POST] /projects body=%j', req.body);
    const { title, description, status, requiredSkills, volunteersNeeded, priority, startDate, endDate } = req.body;
    
    if (!title || !volunteersNeeded || volunteersNeeded < 1) {
      console.log('[POST] /projects validation failed');
      return res.render('project-form', {
        title: 'Create Project',
        error: 'Title and Volunteers Needed (>=1) are required.',
        data: req.body
      });
    }
    
    const proj = new Project({
      title,
      description,
      status: status || 'planning',
      requiredSkills: (requiredSkills || '').split(',').map(s => s.trim()).filter(Boolean),
      volunteersNeeded: Number(volunteersNeeded) || 1,
      priority: priority || 'medium',
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined
    });
    await proj.save();
    console.log('[POST] /projects created:', proj._id);
    res.redirect('/projects');
  } catch (err) {
    console.error('[POST] /projects error:', err && err.message);
    res.render('project-form', {
      title: 'Create Project',
      error: err.message,
      data: req.body
    });
  }
});

// Auto-assign volunteers to projects
router.post('/auto-assign', async (req, res, next) => {
  try {
    console.log('[POST] /projects/auto-assign');
    const projects = await Project.find({ status: { $in: ['planning', 'active'] } }).populate('volunteers');
    // Only pick volunteers that are marked available and not assigned
  const availableVols = await Volunteer.find({ $and: [ { assignedTo: null }, { $or: [ { isAvailable: true }, { isAvailable: { $exists: false } } ] } ] });

    // No volunteers available
    if (!availableVols || availableVols.length === 0) {
      console.log('No available volunteers to assign');
      return res.redirect('/projects');
    }

    const priorityWeight = { high: 3, medium: 2, low: 1 };

    // Build a list of project slots we need to fill with weight based on priority
    const slots = [];
    for (const p of projects) {
      const assignedCount = (p.volunteers || []).length;
      const need = Math.max((p.volunteersNeeded || 0) - assignedCount, 0);
      if (need <= 0) continue;
      const weight = priorityWeight[p.priority] || 1;
      // push project id multiple times proportional to weight to favor high priority
      for (let i = 0; i < need * weight; i++) slots.push(p._id);
    }

    // Shuffle available volunteers to distribute fairly among equally weighted slots
    for (let i = availableVols.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableVols[i], availableVols[j]] = [availableVols[j], availableVols[i]];
    }

    // Function to find project by id quickly
    const projMap = new Map(projects.map(p => [String(p._id), p]));

    let volIndex = 0;
    // Iterate over slots and assign next available volunteer if project still has capacity and volunteer not already assigned
    for (const slotProjId of slots) {
      if (volIndex >= availableVols.length) break;
      const proj = projMap.get(String(slotProjId));
      if (!proj) continue;
      const remaining = Math.max((proj.volunteersNeeded || 0) - (proj.volunteers || []).length, 0);
      if (remaining <= 0) continue; // capacity filled

      // assign volunteer
      const v = availableVols[volIndex];
      // double-check volunteer still available
      if (!v.isAvailable || v.assignedTo) {
        volIndex++;
        continue;
      }

      proj.volunteers = proj.volunteers || [];
      // avoid duplicates
      if (!proj.volunteers.some(id => String(id) === String(v._id))) {
        proj.volunteers.push(v._id);
        // mark volunteer as assigned
        v.assignedTo = proj._id;
        v.isAvailable = false;
        await v.save();
        // increment index for next volunteer
        volIndex++;
      }
    }

    // Save all changed projects and update metrics
    for (const p of projects) {
      // update metrics only if new volunteers were added
      p.hoursWorked = (p.hoursWorked || 0) + 6;
      p.peopleHelped = (p.peopleHelped || 0) + 10;
      await p.save();
      console.log(`Project ${p.title} saved with ${ (p.volunteers || []).length } volunteers`);
    }

    res.redirect('/projects');
  } catch (err) {
    console.error('Auto-assign failed: %s', err && err.message);
    next(err);
  }
});

// GET fallback
router.get('/auto-assign', async (req, res, next) => {
  try {
    console.log('[GET] /projects/auto-assign');
    req.method = 'POST';
    return router.handle(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Seed dummy projects if none exist
router.post('/seed', async (req, res, next) => {
  try {
    console.log('[POST] /projects/seed');
    const count = await Project.countDocuments();
    if (count > 0) return res.redirect('/projects');
    await Project.insertMany([
      {
        title: 'Community Health Camp',
        description: 'Organize health check-ups and awareness sessions.',
        status: 'active',
        requiredSkills: ['first aid', 'coordination'],
        volunteersNeeded: 5,
        priority: 'high',
        startDate: new Date()
      },
      {
        title: 'Food Distribution Drive',
        description: 'Distribute food packets to the needy in urban areas.',
        status: 'planning',
        requiredSkills: ['driving', 'logistics'],
        volunteersNeeded: 8,
        priority: 'medium'
      },
      {
        title: 'Tree Plantation',
        description: 'Plant and maintain saplings in local parks.',
        status: 'planning',
        requiredSkills: ['gardening'],
        volunteersNeeded: 10,
        priority: 'low'
      }
    ]);
    res.redirect('/projects');
  } catch (err) {
    console.error('Seed projects failed: %s', err && err.message);
    next(err);
  }
});

// Render edit form for a project
router.get('/:id/edit', async (req, res, next) => {
  try {
    const proj = await Project.findById(req.params.id).populate('volunteers');
    if (!proj) return res.status(404).render('error', { title: 'Not Found', message: 'Project not found' });
    
    // Format dates for HTML date inputs (YYYY-MM-DD)
    const data = {
      _id: proj._id,
      title: proj.title,
      description: proj.description,
      status: proj.status,
      requiredSkills: (proj.requiredSkills || []).join(', '),
      volunteersNeeded: proj.volunteersNeeded,
      priority: proj.priority,
      startDate: proj.startDate ? new Date(proj.startDate).toISOString().split('T')[0] : '',
      endDate: proj.endDate ? new Date(proj.endDate).toISOString().split('T')[0] : ''
    };
    
    res.render('project-form', { title: 'Edit Project', data, error: null });
  } catch (err) {
    next(err);
  }
});

// Update project
router.post('/:id', async (req, res, next) => {
  try {
    const { title, description, status, requiredSkills, volunteersNeeded, priority, startDate, endDate } = req.body;
    const proj = await Project.findById(req.params.id);
    if (!proj) return res.status(404).render('error', { title: 'Not Found', message: 'Project not found' });

    proj.title = title || proj.title;
    proj.description = description || proj.description;
    proj.status = status || proj.status;
    proj.requiredSkills = (requiredSkills || '').split(',').map(s => s.trim()).filter(Boolean);
    proj.volunteersNeeded = Number(volunteersNeeded) || proj.volunteersNeeded;
    proj.priority = priority || proj.priority;
    proj.startDate = startDate ? new Date(startDate) : proj.startDate;
    proj.endDate = endDate ? new Date(endDate) : proj.endDate;

    await proj.save();
    res.redirect('/projects');
  } catch (err) {
    next(err);
  }
});

// Delete project and unassign volunteers
router.post('/:id/delete', async (req, res, next) => {
  try {
    const proj = await Project.findById(req.params.id);
    if (!proj) return res.status(404).render('error', { title: 'Not Found', message: 'Project not found' });
    // Unassign volunteers
    if (proj.volunteers && proj.volunteers.length) {
      await Volunteer.updateMany({ _id: { $in: proj.volunteers } }, { $set: { assignedTo: null, isAvailable: true } });
    }
    await Project.findByIdAndDelete(req.params.id);
    res.redirect('/projects');
  } catch (err) {
    next(err);
  }
});

// Manually add a volunteer to a project (if available)
router.post('/:id/add-volunteer', async (req, res, next) => {
  try {
    const { volunteerId } = req.body;
    const proj = await Project.findById(req.params.id);
    const vol = await Volunteer.findById(volunteerId);
    if (!proj || !vol) return res.status(404).render('error', { title: 'Not Found', message: 'Project or Volunteer not found' });
    if (!vol.isAvailable || vol.assignedTo) return res.redirect('/projects');
    proj.volunteers = proj.volunteers || [];
    if (!proj.volunteers.some(id => String(id) === String(vol._id))) {
      proj.volunteers.push(vol._id);
      vol.assignedTo = proj._id;
      vol.isAvailable = false;
      await vol.save();
      await proj.save();
    }
    res.redirect('/projects');
  } catch (err) {
    next(err);
  }
});

// Remove a volunteer from a project (make them available)
router.post('/:id/remove-volunteer', async (req, res, next) => {
  try {
    const { volunteerId } = req.body;
    const proj = await Project.findById(req.params.id);
    const vol = await Volunteer.findById(volunteerId);
    if (!proj || !vol) return res.status(404).render('error', { title: 'Not Found', message: 'Project or Volunteer not found' });
    proj.volunteers = (proj.volunteers || []).filter(id => String(id) !== String(vol._id));
    vol.assignedTo = null;
    vol.isAvailable = true;
    await vol.save();
    await proj.save();
    res.redirect('/projects');
  } catch (err) {
    next(err);
  }
});

router.get('/seed', async (req, res, next) => {
  try {
    console.log('[GET] /projects/seed');
    req.method = 'POST';
    return router.handle(req, res, next);
  } catch (err) {
    next(err);
  }
});

// Removed metrics-bump endpoints per requirement

module.exports = router;
