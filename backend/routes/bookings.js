const express = require('express');
const { body, validationResult } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const bookingController = require('../controllers/bookingController');
const sessionController = require('../controllers/sessionController');

const router = express.Router();

router.get('/config', authMiddleware, bookingController.getPaymentConfig);
router.get('/', authMiddleware, bookingController.getMyBookings);
router.get('/:id', authMiddleware, bookingController.getBookingById);

router.post(
  '/',
  authMiddleware,
  [
    body('skillId').isUUID(),
    body('learningLevel').isIn(['Beginner', 'Intermediate', 'Advanced']),
    body('message').optional().isLength({ max: 500 }),
  ],
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array(),
      });
    }
    return bookingController.bookPaidSession(req, res, next);
  },
);

router.post('/:id/create-order', authMiddleware, bookingController.createPaymentOrder);
router.post(
  '/:id/verify-payment',
  authMiddleware,
  bookingController.verifyPayment,
);
router.put('/:id/complete', authMiddleware, bookingController.completeBooking);
router.post('/:id/modules/:moduleIndex/complete', authMiddleware, bookingController.completeModule);
router.put('/:id/schedule', authMiddleware, sessionController.scheduleBooking);
router.put('/:id/recording-mode', authMiddleware, sessionController.useRecordingForBooking);
router.post('/:id/recording', authMiddleware, sessionController.uploadBookingRecording);

module.exports = router;
