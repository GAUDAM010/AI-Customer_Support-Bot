const chatService = require('../services/chatService');
const sessionService = require('../services/sessionService');
const logger = require('../utils/logger');

class ChatController {
  async sendMessage(req, res, next) {
    try {
      const { sessionId, message, userId } = req.body;
      
      // Ensure session exists
      let session = await sessionService.getSessionById(sessionId);
      if (!session) {
        session = await sessionService.createSession(userId || 'anonymous');
      }
      
      // Process the message
      const response = await chatService.processMessage(
        session.id,
        message,
        session.context
      );
      
      // Update session context
      await sessionService.updateSessionContext(session.id, response.updatedContext);
      
      res.json({
        success: true,
        data: {
          sessionId: session.id,
          response: response.reply,
          escalated: response.escalated || false,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logger.error('Error in sendMessage:', error);
      next(error);
    }
  }

  async getHistory(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { limit = 50, offset = 0 } = req.query;
      
      const history = await chatService.getConversationHistory(
        sessionId,
        parseInt(limit),
        parseInt(offset)
      );
      
      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      logger.error('Error in getHistory:', error);
      next(error);
    }
  }

  async clearContext(req, res, next) {
    try {
      const { sessionId } = req.params;
      
      await sessionService.clearSessionContext(sessionId);
      
      res.json({
        success: true,
        message: 'Session context cleared successfully'
      });
    } catch (error) {
      logger.error('Error in clearContext:', error);
      next(error);
    }
  }

  async escalateToHuman(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { reason, priority = 'medium' } = req.body;
      
      const escalation = await chatService.escalateConversation(
        sessionId,
        reason,
        priority
      );
      
      res.json({
        success: true,
        data: escalation
      });
    } catch (error) {
      logger.error('Error in escalateToHuman:', error);
      next(error);
    }
  }
}

module.exports = new ChatController();