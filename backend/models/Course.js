const { DataTypes } = require('sequelize')
const sequelize = require('../config/database')

const Course = sequelize.define('Course', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  courseTitle: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [2, 200],
    },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  tutorId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  levels: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: [],
  },
}, {
  indexes: [
    {
      fields: ['tutorId'],
    },
    {
      fields: ['category'],
    },
  ],
})

module.exports = Course
