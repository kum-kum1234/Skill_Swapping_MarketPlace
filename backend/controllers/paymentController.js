const razorpay = require('razorpay');
const stripe = require('stripe');
const { Payment, CourseEnrollment, Course } = require('../models');
const { validationResult } = require('express-validator');

// Initialize Razorpay
const razorpayInstance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder',
});

// Initialize Stripe
const stripeInstance = stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');

// Create Razorpay order
exports.createRazorpayOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const amount = course.price * 100; // Razorpay expects amount in paise

    const options = {
      amount: amount,
      currency: course.currency || 'INR',
      receipt: `course_${courseId}_${userId}`,
      notes: {
        courseId,
        userId,
      },
    };

    const order = await razorpayInstance.orders.create(options);

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ message: 'Error creating payment order' });
  }
};

// Verify Razorpay payment
exports.verifyRazorpayPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { orderId, paymentId, signature, courseId } = req.body;
    const userId = req.user.id;

    const crypto = require('crypto');
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(orderId + '|' + paymentId)
      .digest('hex');

    if (generatedSignature !== signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    // Create payment record
    const payment = await Payment.create({
      userId,
      requestId: courseId, // Using courseId as requestId for course payments
      amount: req.body.amount / 100,
      currency: req.body.currency || 'INR',
      status: 'completed',
      transactionId: paymentId,
      paymentMethod: 'razorpay',
      gatewayResponse: { orderId, paymentId, signature },
    });

    // Upgrade enrollment to full
    let enrollment = await CourseEnrollment.findOne({
      where: { userId, courseId },
    });

    if (enrollment) {
      await enrollment.update({
        enrollmentType: 'full',
        demoExpiresAt: null,
      });
    } else {
      enrollment = await CourseEnrollment.create({
        userId,
        courseId,
        enrollmentType: 'full',
        status: 'active',
        progress: {},
        overallProgress: 0,
      });
    }

    res.json({
      message: 'Payment verified successfully',
      payment,
      enrollment,
    });
  } catch (error) {
    console.error('Error verifying Razorpay payment:', error);
    res.status(500).json({ message: 'Error verifying payment' });
  }
};

// Create Stripe payment intent
exports.createStripePaymentIntent = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { courseId } = req.body;
    const userId = req.user.id;

    const course = await Course.findByPk(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const amount = Math.round(course.price * 100); // Stripe expects amount in cents

    const paymentIntent = await stripeInstance.paymentIntents.create({
      amount,
      currency: course.currency.toLowerCase() || 'usd',
      metadata: {
        courseId,
        userId,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
    });
  } catch (error) {
    console.error('Error creating Stripe payment intent:', error);
    res.status(500).json({ message: 'Error creating payment intent' });
  }
};

// Confirm Stripe payment
exports.confirmStripePayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { paymentIntentId, courseId } = req.body;
    const userId = req.user.id;

    const paymentIntent = await stripeInstance.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: 'Payment not successful' });
    }

    // Create payment record
    const payment = await Payment.create({
      userId,
      requestId: courseId,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency.toUpperCase(),
      status: 'completed',
      transactionId: paymentIntent.id,
      paymentMethod: 'stripe',
      gatewayResponse: paymentIntent,
    });

    // Upgrade enrollment to full
    let enrollment = await CourseEnrollment.findOne({
      where: { userId, courseId },
    });

    if (enrollment) {
      await enrollment.update({
        enrollmentType: 'full',
        demoExpiresAt: null,
      });
    } else {
      enrollment = await CourseEnrollment.create({
        userId,
        courseId,
        enrollmentType: 'full',
        status: 'active',
        progress: {},
        overallProgress: 0,
      });
    }

    res.json({
      message: 'Payment confirmed successfully',
      payment,
      enrollment,
    });
  } catch (error) {
    console.error('Error confirming Stripe payment:', error);
    res.status(500).json({ message: 'Error confirming payment' });
  }
};

// Get payment history for user
exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const payments = await Payment.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });

    res.json(payments);
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ message: 'Error fetching payment history' });
  }
};

// Refund payment
exports.refundPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findByPk(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (payment.status !== 'completed') {
      return res.status(400).json({ message: 'Payment cannot be refunded' });
    }

    let refund;

    if (payment.paymentMethod === 'razorpay') {
      refund = await razorpayInstance.payments.refund(payment.transactionId, {
        amount: payment.amount * 100,
      });
    } else if (payment.paymentMethod === 'stripe') {
      refund = await stripeInstance.refunds.create({
        payment_intent: payment.transactionId,
        reason: 'requested_by_customer',
      });
    }

    await payment.update({
      status: 'refunded',
      refundedAt: new Date(),
      refundReason: reason,
    });

    // Update enrollment back to demo
    const enrollment = await CourseEnrollment.findOne({
      where: { userId, courseId: payment.requestId },
    });

    if (enrollment) {
      await enrollment.update({
        enrollmentType: 'demo',
        demoExpiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      });
    }

    res.json({
      message: 'Refund processed successfully',
      refund,
      payment,
    });
  } catch (error) {
    console.error('Error processing refund:', error);
    res.status(500).json({ message: 'Error processing refund' });
  }
};
