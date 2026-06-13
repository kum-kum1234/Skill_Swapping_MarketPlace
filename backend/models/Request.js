const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Request = sequelize.define('Request', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  senderId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  receiverId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  skill: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Name of the skill being requested'
  },
  sessionType: {
    type: DataTypes.ENUM('free'),
    allowNull: false,
    defaultValue: 'free',
    comment: 'Free skill swap session'
  },
  sessionMode: {
    type: DataTypes.ENUM('live', 'recorded'),
    allowNull: true,
    defaultValue: 'live',
    comment: 'live = scheduled video call; recorded = uploaded lecture',
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled'),
    defaultValue: 'pending'
  },
  schedule: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Legacy; prefer scheduledAt',
  },
  scheduledAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Fixed date/time for live session',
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
  meetingLink: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: 'Jitsi meeting link for video sessions'
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  indexes: [
    {
      fields: ['senderId']
    },
    {
      fields: ['receiverId']
    },
    {
      fields: ['status']
    }
  ]
});

module.exports = Request;
