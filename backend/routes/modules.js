const express = require('express');
const router = express.Router();
const moduleController = require('../controllers/moduleController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Get all modules for a course
router.get('/course/:courseId', auth, moduleController.getCourseModules);

// Get a single module
router.get('/:moduleId', auth, moduleController.getModuleById);

// Create a new module (tutor only)
router.post(
  '/',
  auth,
  [
    body('courseId').notEmpty().withMessage('Course ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
  ],
  moduleController.createModule
);

// Update a module (tutor only)
router.put(
  '/:moduleId',
  auth,
  moduleController.updateModule
);

// Delete a module (tutor only)
router.delete('/:moduleId', auth, moduleController.deleteModule);

// Reorder modules (tutor only)
router.put('/course/:courseId/reorder', auth, moduleController.reorderModules);

module.exports = router;
