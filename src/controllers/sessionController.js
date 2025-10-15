const sessionService = require('../services/sessionService');
const logger = require('../utils/logger');

class SessionController {
  async createSession(req, res, next) {
    try {
      const { userId, metadata } = req.body;
      
      const session = await sessionService.createSession(userId, metadata);
      
      res.status(201).json({
        success: true,
        data: session
      });
    } catch (error) {
      logger.error('Error in createSession:', error);
      next(error);
    }
  }

  async getSession(req, res, next) {
    try {
      const { sessionId } = req.params;
      
      const session = await sessionService.getSessionById(sessionId);
      
      if (!session) {
        return res.status(404).json({
          success: false,
          error: 'Session not found'
        });
      }
      
      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      logger.error('Error in getSession:', error);
      next(error);
    }
  }

  async updateSessionStatus(req, res, next) {
    try {
      const { sessionId } = req.params;
      const { status } = req.body;
      
      const session = await sessionService.updateSessionStatus(sessionId, status);
      
      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      logger.error('Error in updateSessionStatus:', error);
      next(error);
    }
  }

  async getAllSessions(req, res, next) {
    try {
      const { status, userId, limit = 20, offset = 0 } = req.query;
      
      const sessions = await sessionService.getAllSessions({
        status,
        userId,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      
      res.json({
        success: true,
        data: sessions
      });
    } catch (error) {
      logger.error('Error in getAllSessions:', error);
      next(error);
    }
  }

  async deleteSession(req, res, next) {
    try {
      const { sessionId } = req.params;
      
      await sessionService.deleteSession(sessionId);
      
      res.json({
        success: true,
        message: 'Session deleted successfully'
      });
    } catch (error) {
      logger.error('Error in deleteSession:', error);
      next(error);
    }
  }
}

module.exports = new SessionController();