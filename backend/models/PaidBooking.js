const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const PaidBooking = sequelize.define('PaidBooking', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  learnerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
  },
  teacherId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
  },
  skillId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Skills', key: 'id' },
  },
  skillName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  learningLevel: {
    type: DataTypes.ENUM('Beginner', 'Intermediate', 'Advanced'),
    allowNull: true,
    comment: 'Which track the learner booked (Beginner / Intermediate / Advanced)',
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  currency: {
    type: DataTypes.STRING,
    defaultValue: 'INR',
  },
  status: {
    type: DataTypes.ENUM(
      'demo',
      'payment_pending',
      'paid',
      'completed',
      'cancelled',
    ),
    defaultValue: 'demo',
  },
  demoStartedAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  demoEndsAt: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  paidAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  meetingLink: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  scheduledAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  sessionMode: {
    type: DataTypes.ENUM('live', 'recorded'),
    allowNull: true,
    defaultValue: 'live',
  },
  recordingUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  recordingTitle: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  recordingDescription: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  recordingUploadedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  razorpayOrderId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  razorpayPaymentId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  completedModules: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: [],
    comment: 'Module indices completed by learner, e.g. [0] during demo',
  },
});

module.exports = PaidBooking;
