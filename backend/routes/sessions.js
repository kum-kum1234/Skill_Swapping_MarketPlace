const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

// Get upcoming sessions for the current user
router.get('/upcoming', authMiddleware, sessionController.getUpcomingSessions);

// Request session routes
router.put('/requests/:id/schedule', authMiddleware, sessionController.scheduleRequest);
router.put('/requests/:id/recording-mode', authMiddleware, sessionController.useRecordingForRequest);
router.post('/requests/:id/recording', authMiddleware, upload.single('recording'), sessionController.uploadRequestRecording);

// Booking session routes
router.put('/bookings/:id/schedule', authMiddleware, sessionController.scheduleBooking);
router.put('/bookings/:id/recording-mode', authMiddleware, sessionController.useRecordingForBooking);
router.post('/bookings/:id/recording', authMiddleware, upload.single('recording'), sessionController.uploadBookingRecording);

module.exports = router;
