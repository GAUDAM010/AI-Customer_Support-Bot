const { Message, Session, FAQ } = require('../models');
const llmService = require('./llmService');
const faqService = require('./faqService');
const logger = require('../utils/logger');
const { v4: uuidv4 } = require('uuid');

class ChatService {
  async processMessage(sessionId, message, currentContext = {}) {
    try {
      // Save user message
      await this.saveMessage(sessionId, 'user', message);
      
      // First, try to match with FAQs
      const faqMatch = await faqService.findBestMatch(message);
      
      if (faqMatch && faqMatch.confidence > 0.8) {
        // High confidence FAQ match
        const reply = faqMatch.answer;
        await this.saveMessage(sessionId, 'assistant', reply, { faqId: faqMatch.id });
        
        return {
          reply,
          updatedContext: currentContext,
          escalated: false,
          faqMatched: true
        };
      }
      
      // Get conversation history for context
      const history = await this.getConversationHistory(sessionId, 10);
      
      // Generate response using LLM
      const llmResponse = await llmService.generateResponse(
        message,
        history,
        currentContext,
        faqMatch ? faqMatch.answer : null
      );
      
      // Check if escalation is needed
      const shouldEscalate = this.checkEscalationNeeded(llmResponse);
      
      // Save assistant response
      await this.saveMessage(sessionId, 'assistant', llmResponse.content, {
        tokens: llmResponse.tokens,
        escalationSuggested: shouldEscalate
      });
      
      // Update context
      const updatedContext = {
        ...currentContext,
        lastInteraction: new Date().toISOString(),
        messageCount: (currentContext.messageCount || 0) + 1,
        topics: llmResponse.topics || currentContext.topics || [],
        sentiment: llmResponse.sentiment || currentContext.sentiment
      };
      
      return {
        reply: llmResponse.content,
        updatedContext,
        escalated: shouldEscalate,
        faqMatched: false
      };
    } catch (error) {
      logger.error('Error processing message:', error);
      throw error;
    }
  }
  
  async saveMessage(sessionId, role, content, metadata = {}) {
    try {
      return await Message.create({
        sessionId,
        role,
        content,
        metadata,
        tokens: metadata.tokens || 0
      });
    } catch (error) {
      logger.error('Error saving message:', error);
      throw error;
    }
  }
  
  async getConversationHistory(sessionId, limit = 50, offset = 0) {
    try {
      const messages = await Message.findAll({
        where: { sessionId },
        order: [['createdAt', 'DESC']],
        limit,
        offset
      });
      
      return messages.reverse();
    } catch (error) {
      logger.error('Error getting conversation history:', error);
      throw error;
    }
  }
  
  checkEscalationNeeded(llmResponse) {
    // Check for escalation triggers
    const escalationKeywords = [
      'speak to human',
      'talk to agent',
      'human support',
      'real person',
      'manager',
      'supervisor',
      'complaint',
      'frustrated',
      'angry'
    ];
    
    const contentLower = llmResponse.content.toLowerCase();
    const hasEscalationKeyword = escalationKeywords.some(keyword => 
      contentLower.includes(keyword)
    );
    
    // Check sentiment
    const negativeSentiment = llmResponse.sentiment === 'negative' || 
                             llmResponse.sentiment === 'very_negative';
    
    // Check confidence
    const lowConfidence = llmResponse.confidence && llmResponse.confidence < 0.5;
    
    return hasEscalationKeyword || (negativeSentiment && lowConfidence);
  }
  
  async escalateConversation(sessionId, reason, priority = 'medium') {
    try {
      // Update session status
      const session = await Session.findByPk(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }
      
      session.status = 'escalated';
      session.escalatedAt = new Date();
      session.escalationReason = reason;
      session.escalationPriority = priority;
      await session.save();
      
      // Create escalation ticket (placeholder for integration with ticketing system)
      const escalationId = uuidv4();
      
      // Save system message about escalation
      await this.saveMessage(sessionId, 'system', 
        `Conversation escalated to human support. Reason: ${reason}. Priority: ${priority}`,
        { escalationId }
      );
      
      return {
        escalationId,
        sessionId,
        reason,
        priority,
        timestamp: new Date().toISOString(),
        message: 'Your request has been escalated to our human support team. They will contact you shortly.'
      };
    } catch (error) {
      logger.error('Error escalating conversation:', error);
      throw error;
    }
  }
}

module.exports = new ChatService();