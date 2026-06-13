const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Review = sequelize.define('Review', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  reviewerId: {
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
  requestId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Requests',
      key: 'id'
    }
  },
  bookingId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'PaidBookings',
      key: 'id'
    }
  },
  rating: {
    type: DataTypes.DECIMAL(2, 1),
    allowNull: false,
    validate: {
      min: 0.5,
      max: 5.0
    }
  },
  comment: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: [10, 1000]
    }
  },
  aspects: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Ratings for different aspects: {communication: 5, knowledge: 4, helpfulness: 5}'
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  helpfulCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  indexes: [
    {
      fields: ['reviewerId']
    },
    {
      fields: ['receiverId']
    },
    {
      fields: ['requestId']
    },
    {
      unique: true,
      fields: ['reviewerId', 'requestId']
    }
  ]
});

module.exports = Review;
