const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Achievement = sequelize.define('Achievement', {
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
  badge: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isIn: [['first_skill', 'first_exchange', '5_exchanges', '10_exchanges', '25_exchanges', 'top_rated', 'helper', 'learner', 'expert', 'social_butterfly']]
    }
  },
  xp: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 0
    }
  },
  description: {
    type: DataTypes.STRING,
    allowNull: false
  },
  icon: {
    type: DataTypes.STRING,
    allowNull: true
  },
  unlockedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  indexes: [
    {
      fields: ['userId']
    },
    {
      fields: ['badge']
    },
    {
      unique: true,
      fields: ['userId', 'badge']
    }
  ]
});

module.exports = Achievement;
