const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');

// Create a new session
router.post('/create', sessionController.createSession);

// Get session details
router.get('/:sessionId', sessionController.getSession);

// Update session status
router.patch('/:sessionId/status', sessionController.updateSessionStatus);

// Get all sessions (with optional filters)
router.get('/', sessionController.getAllSessions);

// Delete a session
router.delete('/:sessionId', sessionController.deleteSession);

module.exports = router;