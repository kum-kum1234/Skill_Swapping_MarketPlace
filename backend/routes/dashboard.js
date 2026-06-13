const express = require('express');
const authMiddleware = require('../middleware/auth');
const dashboardController = require('../controllers/dashboardController');

const router = express.Router();

router.get('/', authMiddleware, dashboardController.getDashboard);
router.get('/certificates', authMiddleware, dashboardController.getCertificates);

module.exports = router;
