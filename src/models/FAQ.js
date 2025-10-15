const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const FAQ = sequelize.define('FAQ', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  question: {
    type: DataTypes.TEXT,
    allowNull: false,
    unique: true
  },
  answer: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  category: {
    type: DataTypes.STRING,
    allowNull: true
  },
  keywords: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  helpfulCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  notHelpfulCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  priority: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  timestamps: true,
  indexes: [
    {
      fields: ['category']
    },
    {
      fields: ['isActive']
    },
    {
      fields: ['priority']
    }
  ]
});

module.exports = FAQ;