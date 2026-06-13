const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CourseEnrollment = sequelize.define('CourseEnrollment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id'
    }
  },
  courseId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Courses',
      key: 'id'
    }
  },
  enrollmentType: {
    type: DataTypes.ENUM('full', 'demo'),
    allowNull: false,
    defaultValue: 'demo'
  },
  status: {
    type: DataTypes.ENUM('active', 'completed', 'cancelled', 'expired'),
    defaultValue: 'active'
  },
  enrolledAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  demoExpiresAt: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Demo access expiration date'
  },
  completedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  progress: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: {},
    comment: 'Track module completion, assignment submissions, quiz attempts'
  },
  currentModule: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Currently active module ID'
  },
  overallProgress: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Overall progress percentage (0-100)'
  }
}, {
  indexes: [
    {
      fields: ['userId']
    },
    {
      fields: ['courseId']
    },
    {
      fields: ['enrollmentType']
    },
    {
      fields: ['status']
    },
    {
      unique: true,
      fields: ['userId', 'courseId']
    }
  ]
});

module.exports = CourseEnrollment;
