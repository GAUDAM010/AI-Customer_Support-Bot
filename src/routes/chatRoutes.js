const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { validateMessage } = require('../middleware/validation');
const rateLimiter = require('../middleware/rateLimiter');

// Send a message to the chatbot
router.post('/message', rateLimiter, validateMessage, chatController.sendMessage);

// Get conversation history for a session
router.get('/history/:sessionId', chatController.getHistory);

// Clear conversation context for a session
router.delete('/context/:sessionId', chatController.clearContext);

// Escalate conversation to human support
router.post('/escalate/:sessionId', chatController.escalateToHuman);

module.exports = router;