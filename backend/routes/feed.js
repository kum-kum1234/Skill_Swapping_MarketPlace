const express = require('express');
const feedController = require('../controllers/feedController');
const authMiddleware = require('../middleware/auth');
const { optionalAuth } = require('../middlewares/auth');

const router = express.Router();

// Routes
router.get('/', optionalAuth, feedController.getFeed);
router.get('/recommendations', authMiddleware, feedController.getRecommendations);
router.get('/learner-recommendations', authMiddleware, feedController.getLearnerRecommendations);
router.get('/trending-courses', authMiddleware, feedController.getTrendingCourses);

module.exports = router;
