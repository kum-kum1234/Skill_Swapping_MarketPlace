const express = require('express');
const { body, validationResult } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  [
    body('requestId').optional().isUUID(),
    body('bookingId').optional().isUUID(),
    body('rating').isFloat({ min: 0.5, max: 5 }),
    body('comment').optional().trim().isLength({ min: 10, max: 1000 }),
  ],
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array(),
      });
    }
    if (!req.body.requestId && !req.body.bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Provide requestId or bookingId',
      });
    }
    return reviewController.createReview(req, res);
  },
);

router.get('/user', authMiddleware, reviewController.getUserReviews);
router.get('/request/:requestId', reviewController.getRequestReviews);
router.put('/:id/helpful', authMiddleware, reviewController.markHelpful);

module.exports = router;
