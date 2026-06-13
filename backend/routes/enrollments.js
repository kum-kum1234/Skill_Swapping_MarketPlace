const express = require('express');
const router = express.Router();
const enrollmentController = require('../controllers/enrollmentController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Enroll in a course
router.post(
  '/course/:courseId',
  auth,
  enrollmentController.enrollCourse
);

// Get user's enrollments
router.get('/', auth, enrollmentController.getUserEnrollments);

// Get enrollment details
router.get('/:enrollmentId', auth, enrollmentController.getEnrollmentDetails);

// Upgrade from demo to full enrollment
router.put('/:enrollmentId/upgrade', auth, enrollmentController.upgradeEnrollment);

// Update progress
router.put(
  '/:enrollmentId/progress',
  auth,
  enrollmentController.updateProgress
);

// Get accessible modules (with demo locking)
router.get('/:enrollmentId/modules', auth, enrollmentController.getAccessibleModules);

// Cancel enrollment
router.delete('/:enrollmentId', auth, enrollmentController.cancelEnrollment);

module.exports = router;
