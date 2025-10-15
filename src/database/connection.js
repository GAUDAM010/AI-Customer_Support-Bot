const { Sequelize } = require('sequelize');
const path = require('path');
const logger = require('../utils/logger');

// SQLite database configuration
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '..', '..', 'database.sqlite'),
  logging: (msg) => logger.debug(msg),
  define: {
    timestamps: true,
    underscored: false
  }
});

module.exports = { sequelize };