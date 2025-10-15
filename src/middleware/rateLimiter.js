const rateLimit = require('express-rate-limit');

// Create rate limiter for API endpoints
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // limit each IP to 20 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many requests',
      message: 'Please wait before sending more messages',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

module.exports = apiLimiter;