const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { body } = require('express-validator');
const auth = require('../middleware/auth');

// Razorpay
router.post(
  '/razorpay/order',
  auth,
  [
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ],
  paymentController.createRazorpayOrder
);

router.post(
  '/razorpay/verify',
  auth,
  [
    body('orderId').notEmpty().withMessage('Order ID is required'),
    body('paymentId').notEmpty().withMessage('Payment ID is required'),
    body('signature').notEmpty().withMessage('Signature is required'),
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ],
  paymentController.verifyRazorpayPayment
);

// Stripe
router.post(
  '/stripe/intent',
  auth,
  [
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ],
  paymentController.createStripePaymentIntent
);

router.post(
  '/stripe/confirm',
  auth,
  [
    body('paymentIntentId').notEmpty().withMessage('Payment Intent ID is required'),
    body('courseId').notEmpty().withMessage('Course ID is required'),
  ],
  paymentController.confirmStripePayment
);

// Payment history
router.get('/history', auth, paymentController.getPaymentHistory);

// Refund
router.post(
  '/:paymentId/refund',
  auth,
  paymentController.refundPayment
);

module.exports = router;
