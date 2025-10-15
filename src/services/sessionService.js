const { Session, Message } = require('../models');
const logger = require('../utils/logger');

class SessionService {
  async createSession(userId = 'anonymous', metadata = {}) {
    try {
      const session = await Session.create({
        userId,
        metadata,
        context: {
          startTime: new Date().toISOString(),
          messageCount: 0
        }
      });
      
      return session;
    } catch (error) {
      logger.error('Error creating session:', error);
      throw error;
    }
  }
  
  async getSessionById(sessionId) {
    try {
      const session = await Session.findByPk(sessionId);
      return session;
    } catch (error) {
      logger.error('Error getting session:', error);
      throw error;
    }
  }
  
  async updateSessionContext(sessionId, newContext) {
    try {
      const session = await Session.findByPk(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      session.context = newContext;
      await session.save();
      
      return session;
    } catch (error) {
      logger.error('Error updating session context:', error);
      throw error;
    }
  }
  
  async clearSessionContext(sessionId) {
    try {
      const session = await Session.findByPk(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      session.context = {
        startTime: session.context.startTime || new Date().toISOString(),
        messageCount: 0,
        cleared: true,
        clearedAt: new Date().toISOString()
      };
      await session.save();
      
      return session;
    } catch (error) {
      logger.error('Error clearing session context:', error);
      throw error;
    }
  }
  
  async updateSessionStatus(sessionId, status) {
    try {
      const session = await Session.findByPk(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      session.status = status;
      await session.save();
      
      return session;
    } catch (error) {
      logger.error('Error updating session status:', error);
      throw error;
    }
  }
  
  async getAllSessions(filters = {}) {
    try {
      const where = {};
      
      if (filters.status) {
        where.status = filters.status;
      }
      
      if (filters.userId) {
        where.userId = filters.userId;
      }
      
      const sessions = await Session.findAll({
        where,
        order: [['createdAt', 'DESC']],
        limit: filters.limit || 20,
        offset: filters.offset || 0,
        include: [
          {
            model: Message,
            as: 'messages',
            limit: 1,
            order: [['createdAt', 'DESC']]
          }
        ]
      });
      
      return sessions;
    } catch (error) {
      logger.error('Error getting all sessions:', error);
      throw error;
    }
  }
  
  async deleteSession(sessionId) {
    try {
      const session = await Session.findByPk(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      await session.destroy();
      
      return true;
    } catch (error) {
      logger.error('Error deleting session:', error);
      throw error;
    }
  }
  
  async getSessionStats(sessionId) {
    try {
      const session = await Session.findByPk(sessionId, {
        include: [
          {
            model: Message,
            as: 'messages'
          }
        ]
      });
      
      if (!session) {
        throw new Error('Session not found');
      }
      
      const messageCount = session.messages.length;
      const userMessageCount = session.messages.filter(m => m.role === 'user').length;
      const assistantMessageCount = session.messages.filter(m => m.role === 'assistant').length;
      const totalTokens = session.messages.reduce((sum, m) => sum + (m.tokens || 0), 0);
      
      return {
        sessionId,
        status: session.status,
        messageCount,
        userMessageCount,
        assistantMessageCount,
        totalTokens,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        escalated: session.status === 'escalated',
        escalatedAt: session.escalatedAt
      };
    } catch (error) {
      logger.error('Error getting session stats:', error);
      throw error;
    }
  }
}

module.exports = new SessionService();