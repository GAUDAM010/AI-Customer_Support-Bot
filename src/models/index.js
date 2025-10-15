const Session = require('./Session');
const Message = require('./Message');
const FAQ = require('./FAQ');

// Define associations
Session.hasMany(Message, {
  foreignKey: 'sessionId',
  as: 'messages',
  onDelete: 'CASCADE'
});

Message.belongsTo(Session, {
  foreignKey: 'sessionId',
  as: 'session'
});

module.exports = {
  Session,
  Message,
  FAQ
};