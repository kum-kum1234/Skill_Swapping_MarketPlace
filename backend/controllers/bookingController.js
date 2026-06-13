const { PaidBooking, Skill, User } = require('../models');
const { Op } = require('sequelize');
const {
  DEMO_DAYS,
  isRazorpayConfigured,
  createOrder,
  verifyPaymentSignature,
  getPublicKey,
  computeDemoEndDate,
  refreshBookingPaymentStatus,
} = require('../services/razorpayService');
const { getTrackPlan, LEARNING_TRACKS } = require('../utils/levelPlans');
const { enrichSession } = require('../utils/sessionHelpers');
const { enrichBookingModules, DEMO_FREE_MODULES } = require('../utils/courseModules');

const userInclude = [
  { model: User, as: 'learner', attributes: ['id', 'name', 'email', 'rating', 'xp', 'bio'] },
  { model: User, as: 'teacher', attributes: ['id', 'name', 'email', 'rating', 'xp', 'bio'] },
  {
    model: Skill,
    as: 'skill',
    attributes: ['id', 'name', 'category', 'level', 'price', 'isPaidAvailable', 'levelPlans'],
  },
];

function buildMeetingLink(bookingId) {
  return `https://meet.jit.si/ssm-paid-${bookingId}`;
}

async function hydrateBooking(booking) {
  const plain = booking.get ? booking.get({ plain: true }) : booking;
  refreshBookingPaymentStatus(plain);
  if (plain.status === 'demo' && new Date() >= new Date(plain.demoEndsAt)) {
    await PaidBooking.update({ status: 'payment_pending' }, { where: { id: plain.id } });
    plain.status = 'payment_pending';
  }
  const now = new Date();
  plain.demoDaysRemaining = Math.max(
    0,
    Math.ceil((new Date(plain.demoEndsAt) - now) / (1000 * 60 * 60 * 24)),
  );
  plain.canPayNow =
    plain.status === 'payment_pending' ||
    (plain.status === 'demo' && now >= new Date(plain.demoEndsAt));
  plain.isDemoActive = plain.status === 'demo' && now < new Date(plain.demoEndsAt);
  const session = enrichSession(plain);
  const skill = plain.skill || booking.skill;
  if (skill) {
    const moduleAccess = enrichBookingModules(session, skill);
    Object.assign(session, moduleAccess);
  }
  return session;
}

// Book paid session — starts 10-day free demo
const bookPaidSession = async (req, res) => {
  try {
    const { skillId, message, learningLevel } = req.body;
    const learnerId = req.user.id;

    const skill = await Skill.findOne({
      where: { id: skillId, type: 'have', isActive: true, isPaidAvailable: true },
      include: [{ model: User, as: 'user' }],
    });

    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Paid teaching is not available for this skill',
      });
    }

    if (skill.userId === learnerId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book your own skill',
      });
    }

    if (!learningLevel || !LEARNING_TRACKS.includes(learningLevel)) {
      return res.status(400).json({
        success: false,
        message: 'Select a learning level: Beginner, Intermediate, or Advanced',
      });
    }

    const trackPlan = getTrackPlan(skill.levelPlans, learningLevel);
    const bookingPrice = trackPlan?.price ?? (skill.price ? Number(skill.price) : null);

    if (!bookingPrice || bookingPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: `Paid teaching is not available for the ${learningLevel} track`,
      });
    }

    const existing = await PaidBooking.findOne({
      where: {
        learnerId,
        skillId,
        status: { [Op.in]: ['demo', 'payment_pending', 'paid'] },
      },
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active booking for this skill',
        data: { booking: await hydrateBooking(existing) },
      });
    }

    const demoStartedAt = new Date();
    const demoEndsAt = computeDemoEndDate(demoStartedAt);
    const meetingLink = buildMeetingLink(`${learnerId}-${skillId}-${Date.now()}`);

    const booking = await PaidBooking.create({
      learnerId,
      teacherId: skill.userId,
      skillId: skill.id,
      skillName: skill.name,
      learningLevel,
      price: bookingPrice,
      currency: 'INR',
      status: 'demo',
      demoStartedAt,
      demoEndsAt,
      meetingLink,
      message: message || null,
      completedModules: [],
    });

    const full = await PaidBooking.findByPk(booking.id, { include: userInclude });

    res.status(201).json({
      success: true,
      message: `10-day free demo started. Module 1 is open now; other modules unlock after payment. Demo ends in ${DEMO_DAYS} days.`,
      data: { booking: await hydrateBooking(full) },
    });
  } catch (error) {
    console.error('Book paid session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getMyBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.query.role;

    const where =
      role === 'teaching'
        ? { teacherId: userId }
        : role === 'learning'
          ? { learnerId: userId }
          : {
              [Op.or]: [{ learnerId: userId }, { teacherId: userId }],
            };

    const bookings = await PaidBooking.findAll({
      where,
      include: userInclude,
      order: [['createdAt', 'DESC']],
    });

    const hydrated = await Promise.all(bookings.map((b) => hydrateBooking(b)));

    res.status(200).json({
      success: true,
      data: { bookings: hydrated },
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const booking = await PaidBooking.findByPk(id, { include: userInclude });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.learnerId !== userId && booking.teacherId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: { booking: await hydrateBooking(booking) },
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const createPaymentOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const booking = await PaidBooking.findByPk(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.learnerId !== userId) {
      return res.status(403).json({ success: false, message: 'Only the learner can pay' });
    }

    await hydrateBooking(booking);
    await booking.reload();

    const now = new Date();
    if (booking.status === 'demo' && now < new Date(booking.demoEndsAt)) {
      return res.status(400).json({
        success: false,
        message: `Complete your ${DEMO_DAYS}-day free demo first. Payment opens on ${new Date(booking.demoEndsAt).toLocaleDateString()}.`,
        data: { demoEndsAt: booking.demoEndsAt },
      });
    }

    if (booking.status === 'paid' || booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'This session is already paid',
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'This booking was cancelled',
      });
    }

    const order = await createOrder(booking.price, booking.id, {
      skill: booking.skillName,
      bookingId: booking.id,
    });

    await booking.update({
      razorpayOrderId: order.id,
      status: 'payment_pending',
    });

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency || 'INR',
        keyId: getPublicKey(),
        mockPayment: !isRazorpayConfigured(),
        booking: await hydrateBooking(booking),
      },
    });
  } catch (error) {
    console.error('Create payment order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const verifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const userId = req.user.id;

    const booking = await PaidBooking.findByPk(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.learnerId !== userId) {
      return res.status(403).json({ success: false, message: 'Only the learner can verify payment' });
    }

    const orderId = razorpay_order_id || booking.razorpayOrderId;
    const paymentId = razorpay_payment_id || `mock_pay_${id}`;
    const signature = razorpay_signature || 'mock_payment_ok';

    if (!verifyPaymentSignature(orderId, paymentId, signature)) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    await booking.update({
      status: 'paid',
      paidAt: new Date(),
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
    });

    await User.increment({ xp: 15 }, { where: { id: booking.teacherId } });
    await User.increment({ xp: 10 }, { where: { id: booking.learnerId } });

    const full = await PaidBooking.findByPk(id, { include: userInclude });

    res.status(200).json({
      success: true,
      message: 'Payment successful. Enjoy your paid learning sessions!',
      data: { booking: await hydrateBooking(full) },
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const completeBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const booking = await PaidBooking.findByPk(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.learnerId !== userId && booking.teacherId !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (booking.status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Only paid sessions can be marked complete',
      });
    }

    await booking.update({ status: 'completed' });
    const { issueCertificate } = require('../utils/certificateHelper');
    await issueCertificate({
      userId: booking.learnerId,
      skillName: booking.skillName,
      sourceType: 'paid',
      sourceId: booking.id,
      learningLevel: booking.learningLevel,
    });
    const full = await PaidBooking.findByPk(id, { include: userInclude });

    res.status(200).json({
      success: true,
      message: 'Session marked as completed',
      data: { booking: await hydrateBooking(full) },
    });
  } catch (error) {
    console.error('Complete booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message,
    });
  }
};

const getPaymentConfig = async (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      demoDays: DEMO_DAYS,
      demoFreeModules: DEMO_FREE_MODULES,
      razorpayEnabled: isRazorpayConfigured(),
      keyId: getPublicKey(),
    },
  });
};

const completeModule = async (req, res) => {
  try {
    const { id, moduleIndex } = req.params;
    const idx = Number(moduleIndex);
    const userId = req.user.id;

    const booking = await PaidBooking.findByPk(id, { include: userInclude });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.learnerId !== userId) {
      return res.status(403).json({ success: false, message: 'Only the learner can complete modules' });
    }

    const plain = await hydrateBooking(booking);
    const target = plain.modules?.find((m) => m.index === idx);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Module not found' });
    }
    if (target.locked) {
      return res.status(403).json({
        success: false,
        message: target.lockReason || 'This module is locked',
      });
    }
    if (target.completed) {
      return res.status(400).json({ success: false, message: 'Module already completed' });
    }

    if (plain.isDemoActive && idx >= DEMO_FREE_MODULES) {
      return res.status(403).json({
        success: false,
        message: 'During the free demo you can complete Module 1 only. Pay to unlock the rest.',
      });
    }

    const completed = Array.isArray(booking.completedModules)
      ? [...booking.completedModules]
      : [];
    if (plain.isDemoActive && completed.length >= DEMO_FREE_MODULES) {
      return res.status(403).json({
        success: false,
        message: 'Demo allows completing one module. Pay to continue with the full course.',
      });
    }

    completed.push(idx);
    await booking.update({ completedModules: completed });

    const full = await PaidBooking.findByPk(id, { include: userInclude });
    res.status(200).json({
      success: true,
      message:
        plain.isDemoActive && idx === 0
          ? 'Module 1 completed during your free demo. Pay to unlock remaining modules.'
          : 'Module marked complete',
      data: { booking: await hydrateBooking(full) },
    });
  } catch (error) {
    console.error('Complete module error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

module.exports = {
  bookPaidSession,
  getMyBookings,
  getBookingById,
  createPaymentOrder,
  verifyPayment,
  completeBooking,
  completeModule,
  getPaymentConfig,
};
