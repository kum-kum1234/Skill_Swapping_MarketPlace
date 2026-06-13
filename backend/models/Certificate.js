const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Certificate = sequelize.define('Certificate', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'Users', key: 'id' },
  },
  skillName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  sourceType: {
    type: DataTypes.ENUM('swap', 'paid'),
    allowNull: false,
  },
  sourceId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  learningLevel: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  issuedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
});

module.exports = Certificate;
