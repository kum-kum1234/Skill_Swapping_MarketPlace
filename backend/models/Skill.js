const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Skill = sequelize.define('Skill', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [2, 100],
    },
  },
  type: {
    type: DataTypes.ENUM('have', 'want'),
    allowNull: false,
    comment: 'have: skills user can teach, want: skills user wants to learn',
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Users',
      key: 'id',
    },
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isIn: [
        [
          'Programming',
          'Design',
          'Marketing',
          'Business',
          'Language',
          'Music',
          'Art',
          'Sports',
          'Cooking',
          'Other',
        ],
      ],
    },
  },
  level: {
    type: DataTypes.ENUM('Beginner', 'Intermediate', 'Advanced', 'Expert'),
    allowNull: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  isSwapAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Mode 1: free skill swap',
  },
  isPaidAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Mode 2: paid teaching sessions',
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    comment: 'Legacy min price; use levelPlans for tiered pricing',
  },
  levelPlans: {
    type: DataTypes.JSON,
    allowNull: true,
    comment:
      'Per-track paid plans: Beginner/Intermediate/Advanced with price, curriculum, duration, practice',
  },
});

module.exports = Skill;
