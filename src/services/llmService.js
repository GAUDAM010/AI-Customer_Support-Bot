const OpenAI = require('openai');
const logger = require('../utils/logger');
const promptTemplates = require('../config/prompts');

class LLMService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here'
    });
    this.model = process.env.LLM_MODEL || 'gpt-3.5-turbo';
  }
  
  async generateResponse(userMessage, conversationHistory, context, faqHint = null) {
    try {
      // Prepare conversation history for the prompt
      const historyText = this.formatHistory(conversationHistory);
      
      // Build the system prompt
      const systemPrompt = this.buildSystemPrompt(context, faqHint);
      
      // Prepare messages for the API
      const messages = [
        { role: 'system', content: systemPrompt },
        ...this.formatMessagesForAPI(conversationHistory.slice(-10)),
        { role: 'user', content: userMessage }
      ];
      
      // Call OpenAI API
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: messages,
        temperature: 0.7,
        max_tokens: 500,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      });
      
      const response = completion.choices[0].message.content;
      const tokens = completion.usage?.total_tokens || 0;
      
      // Analyze response for additional metadata
      const analysis = this.analyzeResponse(response, userMessage);
      
      return {
        content: response,
        tokens,
        confidence: analysis.confidence,
        sentiment: analysis.sentiment,
        topics: analysis.topics
      };
    } catch (error) {
      logger.error('Error generating LLM response:', error);
      
      // Fallback response
      return {
        content: "I apologize, but I'm having trouble processing your request right now. Would you like to speak with a human agent?",
        tokens: 0,
        confidence: 0,
        sentiment: 'neutral',
        topics: []
      };
    }
  }
  
  buildSystemPrompt(context, faqHint) {
    let prompt = promptTemplates.SYSTEM_PROMPT;
    
    if (context && context.topics && context.topics.length > 0) {
      prompt += `\n\nCurrent conversation topics: ${context.topics.join(', ')}`;
    }
    
    if (faqHint) {
      prompt += `\n\nRelevant FAQ information that might help: ${faqHint}`;
    }
    
    prompt += `\n\nRemember to:
    - Be helpful, empathetic, and professional
    - If you're unsure about something, suggest escalation to human support
    - Keep responses concise but complete
    - Ask clarifying questions when needed`;
    
    return prompt;
  }
  
  formatHistory(history) {
    return history.map(msg => 
      `${msg.role}: ${msg.content}`
    ).join('\n');
  }
  
  formatMessagesForAPI(history) {
    return history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));
  }
  
  analyzeResponse(response, userMessage) {
    // Simple analysis - can be enhanced with more sophisticated NLP
    const responseLower = response.toLowerCase();
    const userMessageLower = userMessage.toLowerCase();
    
    // Confidence detection
    let confidence = 0.7; // default
    if (responseLower.includes("i'm not sure") || 
        responseLower.includes("i don't know") ||
        responseLower.includes("might be")) {
      confidence = 0.3;
    } else if (responseLower.includes("definitely") || 
               responseLower.includes("certainly") ||
               responseLower.includes("absolutely")) {
      confidence = 0.9;
    }
    
    // Sentiment analysis (simplified)
    let sentiment = 'neutral';
    const negativeWords = ['problem', 'issue', 'error', 'broken', 'not working', 'frustrated', 'angry'];
    const positiveWords = ['thank', 'great', 'excellent', 'perfect', 'solved', 'helpful'];
    
    const hasNegative = negativeWords.some(word => userMessageLower.includes(word));
    const hasPositive = positiveWords.some(word => userMessageLower.includes(word));
    
    if (hasNegative && !hasPositive) {
      sentiment = 'negative';
    } else if (hasPositive && !hasNegative) {
      sentiment = 'positive';
    }
    
    // Topic extraction (simplified)
    const topics = [];
    const topicKeywords = {
      'billing': ['payment', 'invoice', 'charge', 'bill', 'subscription'],
      'technical': ['error', 'bug', 'crash', 'not working', 'issue'],
      'account': ['login', 'password', 'account', 'profile', 'settings'],
      'product': ['feature', 'how to', 'usage', 'functionality']
    };
    
    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      if (keywords.some(keyword => userMessageLower.includes(keyword))) {
        topics.push(topic);
      }
    }
    
    return { confidence, sentiment, topics };
  }
  
  async generateSummary(messages) {
    try {
      const messagesText = this.formatHistory(messages);
      
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'Summarize the following customer support conversation in 2-3 sentences. Focus on the main issue and resolution.'
          },
          {
            role: 'user',
            content: messagesText
          }
        ],
        temperature: 0.5,
        max_tokens: 150
      });
      
      return completion.choices[0].message.content;
    } catch (error) {
      logger.error('Error generating summary:', error);
      return 'Unable to generate summary';
    }
  }
}

module.exports = new LLMService();