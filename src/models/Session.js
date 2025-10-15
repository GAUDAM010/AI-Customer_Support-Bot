const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const Session = sequelize.define('Session', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  userId: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'anonymous'
  },
  status: {
    type: DataTypes.ENUM('active', 'closed', 'escalated'),
    defaultValue: 'active'
  },
  context: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  escalatedAt: {
    type: DataTypes.DATE,
    allowNull: true
  },
  escalationReason: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  escalationPriority: {
    type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
    allowNull: true
  }
}, {
  timestamps: true,
  indexes: [
    {
      fields: ['userId']
    },
    {
      fields: ['status']
    },
    {
      fields: ['createdAt']
    }
  ]
});

module.exports = Session;