const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Get all quizzes for a course
router.get('/course/:courseId', auth, quizController.getCourseQuizzes);

// Get a single quiz
router.get('/:quizId', auth, quizController.getQuizById);

// Create a new quiz (tutor only)
router.post(
  '/',
  auth,
  [
    body('courseId').notEmpty().withMessage('Course ID is required'),
    body('title').notEmpty().withMessage('Title is required'),
    body('questions').isArray().withMessage('Questions must be an array'),
  ],
  quizController.createQuiz
);

// Update a quiz (tutor only)
router.put('/:quizId', auth, quizController.updateQuiz);

// Delete a quiz (tutor only)
router.delete('/:quizId', auth, quizController.deleteQuiz);

// Start a quiz attempt (learner)
router.post('/:quizId/attempts', auth, quizController.startQuizAttempt);

// Submit a quiz attempt (learner)
router.put(
  '/attempts/:attemptId/submit',
  auth,
  [
    body('answers').isArray().withMessage('Answers must be an array'),
  ],
  quizController.submitQuizAttempt
);

// Get quiz attempts for a user
router.get('/:quizId/attempts', auth, quizController.getUserQuizAttempts);

// Get all attempts for a quiz (tutor only)
router.get('/:quizId/attempts/all', auth, quizController.getQuizAllAttempts);

module.exports = router;
