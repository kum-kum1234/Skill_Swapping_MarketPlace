const express = require('express');
const gamificationController = require('../controllers/gamificationController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.get('/achievements', authMiddleware, gamificationController.getUserAchievements);
router.get('/leaderboard', authMiddleware, gamificationController.getLeaderboard);

module.exports = router;
