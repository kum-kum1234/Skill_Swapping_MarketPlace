const crypto = require('crypto');

const DEMO_DAYS = 10;

function isRazorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function getRazorpayInstance() {
  if (!isRazorpayConfigured()) return null;
  // eslint-disable-next-line global-require
  const Razorpay = require('razorpay');
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function createOrder(amountInr, receiptId, notes = {}) {
  const razorpay = getRazorpayInstance();
  if (!razorpay) {
    return {
      mock: true,
      id: `mock_order_${receiptId}`,
      amount: Math.round(Number(amountInr) * 100),
      currency: 'INR',
    };
  }

  const order = await razorpay.orders.create({
    amount: Math.round(Number(amountInr) * 100),
    currency: 'INR',
    receipt: String(receiptId).slice(0, 40),
    notes,
  });
  return order;
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  if (!isRazorpayConfigured()) {
    return String(signature) === 'mock_payment_ok';
  }

  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}

function getPublicKey() {
  return process.env.RAZORPAY_KEY_ID || null;
}

function computeDemoEndDate(start = new Date()) {
  const end = new Date(start);
  end.setDate(end.getDate() + DEMO_DAYS);
  return end;
}

function refreshBookingPaymentStatus(booking) {
  const now = new Date();
  if (booking.status === 'demo' && now >= new Date(booking.demoEndsAt)) {
    booking.status = 'payment_pending';
  }
  return booking;
}

module.exports = {
  DEMO_DAYS,
  isRazorpayConfigured,
  createOrder,
  verifyPaymentSignature,
  getPublicKey,
  computeDemoEndDate,
  refreshBookingPaymentStatus,
};
