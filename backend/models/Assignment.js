const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Assignment = sequelize.define('Assignment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  courseId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Courses',
      key: 'id'
    }
  },
  moduleId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'Modules',
      key: 'id'
    }
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  instructions: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  dueDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  maxPoints: {
    type: DataTypes.INTEGER,
    defaultValue: 100
  },
  attachmentUrl: {
    type: DataTypes.STRING,
    allowNull: true
  },
  submissionType: {
    type: DataTypes.ENUM('file', 'text', 'link'),
    defaultValue: 'file'
  },
  isPublished: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  order: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  indexes: [
    {
      fields: ['courseId']
    },
    {
      fields: ['moduleId']
    },
    {
      fields: ['dueDate']
    }
  ]
});

module.exports = Assignment;
