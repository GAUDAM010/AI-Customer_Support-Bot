const Joi = require('joi');

const messageSchema = Joi.object({
  sessionId: Joi.string().uuid().optional(),
  message: Joi.string().min(1).max(1000).required(),
  userId: Joi.string().optional()
});

const validateMessage = (req, res, next) => {
  const { error } = messageSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.details.map(d => d.message)
    });
  }
  
  next();
};

module.exports = {
  validateMessage
};