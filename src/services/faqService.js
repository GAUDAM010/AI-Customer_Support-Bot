const { FAQ } = require('../models');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

class FAQService {
  async findBestMatch(query) {
    try {
      // Get all active FAQs
      const faqs = await FAQ.findAll({
        where: { isActive: true },
        order: [['priority', 'DESC']]
      });
      
      if (faqs.length === 0) {
        return null;
      }
      
      // Simple keyword matching (can be enhanced with better NLP)
      let bestMatch = null;
      let highestScore = 0;
      
      const queryLower = query.toLowerCase();
      const queryWords = queryLower.split(/\s+/);
      
      for (const faq of faqs) {
        let score = 0;
        
        // Check question similarity
        const questionLower = faq.question.toLowerCase();
        if (questionLower.includes(queryLower)) {
          score += 10;
        }
        
        // Check keyword matches
        const keywords = faq.keywords || [];
        for (const keyword of keywords) {
          if (queryLower.includes(keyword.toLowerCase())) {
            score += 5;
          }
        }
        
        // Check word overlap
        const faqWords = questionLower.split(/\s+/);
        for (const queryWord of queryWords) {
          if (faqWords.includes(queryWord) && queryWord.length > 3) {
            score += 2;
          }
        }
        
        // Apply priority bonus
        score += faq.priority * 0.5;
        
        if (score > highestScore) {
          highestScore = score;
          bestMatch = faq;
        }
      }
      
      // Calculate confidence (normalized score)
      const confidence = Math.min(highestScore / 20, 1);
      
      if (bestMatch && confidence > 0.3) {
        // Increment helpful count (optimistically)
        await this.incrementHelpfulCount(bestMatch.id);
        
        return {
          id: bestMatch.id,
          question: bestMatch.question,
          answer: bestMatch.answer,
          category: bestMatch.category,
          confidence
        };
      }
      
      return null;
    } catch (error) {
      logger.error('Error finding FAQ match:', error);
      return null;
    }
  }
  
  async createFAQ(data) {
    try {
      const faq = await FAQ.create(data);
      return faq;
    } catch (error) {
      logger.error('Error creating FAQ:', error);
      throw error;
    }
  }
  
  async updateFAQ(id, data) {
    try {
      const faq = await FAQ.findByPk(id);
      if (!faq) {
        throw new Error('FAQ not found');
      }
      
      await faq.update(data);
      return faq;
    } catch (error) {
      logger.error('Error updating FAQ:', error);
      throw error;
    }
  }
  
  async deleteFAQ(id) {
    try {
      const faq = await FAQ.findByPk(id);
      if (!faq) {
        throw new Error('FAQ not found');
      }
      
      await faq.destroy();
      return true;
    } catch (error) {
      logger.error('Error deleting FAQ:', error);
      throw error;
    }
  }
  
  async getFAQsByCategory(category) {
    try {
      const faqs = await FAQ.findAll({
        where: {
          category,
          isActive: true
        },
        order: [['priority', 'DESC'], ['helpfulCount', 'DESC']]
      });
      
      return faqs;
    } catch (error) {
      logger.error('Error getting FAQs by category:', error);
      throw error;
    }
  }
  
  async incrementHelpfulCount(id) {
    try {
      await FAQ.increment('helpfulCount', {
        where: { id }
      });
    } catch (error) {
      logger.error('Error incrementing helpful count:', error);
    }
  }
  
  async incrementNotHelpfulCount(id) {
    try {
      await FAQ.increment('notHelpfulCount', {
        where: { id }
      });
    } catch (error) {
      logger.error('Error incrementing not helpful count:', error);
    }
  }
  
  async seedFAQs() {
    try {
      const defaultFAQs = [
        {
          question: "How do I reset my password?",
          answer: "To reset your password, click on the 'Forgot Password' link on the login page. Enter your email address, and we'll send you instructions to reset your password.",
          category: "account",
          keywords: ["password", "reset", "forgot", "login"],
          priority: 10
        },
        {
          question: "What payment methods do you accept?",
          answer: "We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers. All payments are processed securely.",
          category: "billing",
          keywords: ["payment", "credit card", "paypal", "billing"],
          priority: 9
        },
        {
          question: "How can I cancel my subscription?",
          answer: "You can cancel your subscription at any time from your account settings. Go to Settings > Subscription > Cancel Subscription. Your access will continue until the end of your billing period.",
          category: "billing",
          keywords: ["cancel", "subscription", "unsubscribe"],
          priority: 8
        },
        {
          question: "Is my data secure?",
          answer: "Yes, we take data security very seriously. All data is encrypted both in transit and at rest. We comply with GDPR and other data protection regulations.",
          category: "security",
          keywords: ["security", "data", "privacy", "gdpr", "encryption"],
          priority: 9
        },
        {
          question: "How do I contact customer support?",
          answer: "You can reach our customer support team through this chat, email us at support@example.com, or call us at 1-800-EXAMPLE during business hours (9 AM - 5 PM EST, Monday-Friday).",
          category: "support",
          keywords: ["contact", "support", "help", "email", "phone"],
          priority: 10
        }
      ];
      
      for (const faqData of defaultFAQs) {
        await FAQ.findOrCreate({
          where: { question: faqData.question },
          defaults: faqData
        });
      }
      
      logger.info('Default FAQs seeded successfully');
    } catch (error) {
      logger.error('Error seeding FAQs:', error);
    }
  }
}

module.exports = new FAQService();