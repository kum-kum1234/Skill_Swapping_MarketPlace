const express = require('express');
const router = express.Router();
const assignmentController = require('../controllers/assignmentController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Get all assignments for a course
router.get('/course/:courseId', auth, assignmentController.getCourseAssignments);

// Get a single assignment
router.get('/:assignmentId', auth, assignmentController.getAssignmentById);

// Create a new assignment (tutor only)
router.post(
  '/',
  auth,
  [
    body('courseId').notEmpty().withMessage('Course ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
  ],
  assignmentController.createAssignment
);

// Update an assignment (tutor only)
router.put('/:assignmentId', auth, assignmentController.updateAssignment);

// Delete an assignment (tutor only)
router.delete('/:assignmentId', auth, assignmentController.deleteAssignment);

// Submit an assignment (learner)
router.post(
  '/:assignmentId/submit',
  auth,
  assignmentController.submitAssignment
);

// Get all submissions for an assignment (tutor only)
router.get('/:assignmentId/submissions', auth, assignmentController.getAssignmentSubmissions);

// Grade a submission (tutor only)
router.put(
  '/submissions/:submissionId/grade',
  auth,
  [
    body('grade').isInt({ min: 0, max: 100 }).withMessage('Grade must be between 0 and 100'),
  ],
  assignmentController.gradeSubmission
);

// Get user's submissions for a course
router.get('/course/:courseId/user/submissions', auth, assignmentController.getUserSubmissions);

module.exports = router;
