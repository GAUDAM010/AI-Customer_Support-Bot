// Chat Application JavaScript
class ChatApp {
    constructor() {
        this.sessionId = null;
        this.userId = this.generateUserId();
        this.isTyping = false;
        this.messageQueue = [];
        
        this.initElements();
        this.initEventListeners();
        this.initSession();
    }
    
    initElements() {
        this.elements = {
            chatMessages: document.getElementById('chatMessages'),
            messageInput: document.getElementById('messageInput'),
            sendButton: document.getElementById('sendButton'),
            typingIndicator: document.getElementById('typingIndicator'),
            statusIndicator: document.getElementById('statusIndicator'),
            statusText: document.getElementById('statusText'),
            clearButton: document.getElementById('clearButton'),
            escalateButton: document.getElementById('escalateButton'),
            newSessionButton: document.getElementById('newSessionButton'),
            escalationModal: document.getElementById('escalationModal'),
            escalationReason: document.getElementById('escalationReason'),
            escalationPriority: document.getElementById('escalationPriority'),
            cancelEscalation: document.getElementById('cancelEscalation'),
            confirmEscalation: document.getElementById('confirmEscalation')
        };
    }
    
    initEventListeners() {
        // Message input events
        this.elements.sendButton.addEventListener('click', () => this.sendMessage());
        this.elements.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // Action buttons
        this.elements.clearButton.addEventListener('click', () => this.clearConversation());
        this.elements.escalateButton.addEventListener('click', () => this.showEscalationModal());
        this.elements.newSessionButton.addEventListener('click', () => this.startNewSession());
        
        // Escalation modal
        this.elements.cancelEscalation.addEventListener('click', () => this.hideEscalationModal());
        this.elements.confirmEscalation.addEventListener('click', () => this.escalateToHuman());
        
        // Close modal on outside click
        this.elements.escalationModal.addEventListener('click', (e) => {
            if (e.target === this.elements.escalationModal) {
                this.hideEscalationModal();
            }
        });
    }
    
    async initSession() {
        try {
            const response = await fetch('/api/sessions/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: this.userId,
                    metadata: {
                        userAgent: navigator.userAgent,
                        timestamp: new Date().toISOString()
                    }
                })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.sessionId = data.data.id;
                this.setStatus('connected');
            } else {
                this.setStatus('error');
            }
        } catch (error) {
            console.error('Failed to initialize session:', error);
            this.setStatus('error');
        }
    }
    
    async sendMessage() {
        const message = this.elements.messageInput.value.trim();
        
        if (!message || !this.sessionId) return;
        
        // Disable input while sending
        this.elements.messageInput.value = '';
        this.elements.sendButton.disabled = true;
        
        // Add user message to chat
        this.addMessage(message, 'user');
        
        // Show typing indicator
        this.showTyping();
        
        try {
            const response = await fetch('/api/chat/message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sessionId: this.sessionId,
                    message: message,
                    userId: this.userId
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.hideTyping();
                this.addMessage(data.data.response, 'bot');
                
                if (data.data.escalated) {
                    this.addSystemMessage('This conversation has been escalated to human support.');
                }
            } else {
                this.hideTyping();
                this.addMessage('Sorry, I encountered an error. Please try again.', 'bot');
            }
        } catch (error) {
            console.error('Failed to send message:', error);
            this.hideTyping();
            this.addMessage('Connection error. Please check your internet and try again.', 'bot');
        } finally {
            this.elements.sendButton.disabled = false;
            this.elements.messageInput.focus();
        }
    }
    
    addMessage(content, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;
        
        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        avatarDiv.textContent = type === 'user' ? '👤' : '🤖';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        const messageText = document.createElement('p');
        messageText.textContent = content;
        
        const timeSpan = document.createElement('span');
        timeSpan.className = 'message-time';
        timeSpan.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        contentDiv.appendChild(messageText);
        contentDiv.appendChild(timeSpan);
        
        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        
        this.elements.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }
    
    addSystemMessage(content) {
        const systemDiv = document.createElement('div');
        systemDiv.className = 'system-message';
        systemDiv.textContent = content;
        
        this.elements.chatMessages.appendChild(systemDiv);
        this.scrollToBottom();
    }
    
    showTyping() {
        this.elements.typingIndicator.classList.add('active');
        this.scrollToBottom();
    }
    
    hideTyping() {
        this.elements.typingIndicator.classList.remove('active');
    }
    
    scrollToBottom() {
        setTimeout(() => {
            this.elements.chatMessages.scrollTop = this.elements.chatMessages.scrollHeight;
        }, 100);
    }
    
    async clearConversation() {
        if (!this.sessionId) return;
        
        if (confirm('Are you sure you want to clear the conversation context?')) {
            try {
                const response = await fetch(`/api/chat/context/${this.sessionId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.addSystemMessage('Conversation context has been cleared.');
                }
            } catch (error) {
                console.error('Failed to clear context:', error);
            }
        }
    }
    
    async startNewSession() {
        if (confirm('Start a new conversation? Current session will end.')) {
            // Clear chat messages
            this.elements.chatMessages.innerHTML = '';
            
            // Add welcome message
            const welcomeDiv = document.createElement('div');
            welcomeDiv.className = 'message bot-message';
            welcomeDiv.innerHTML = `
                <div class="message-avatar">🤖</div>
                <div class="message-content">
                    <p>Hello! I'm your AI assistant. How can I help you today?</p>
                    <span class="message-time"></span>
                </div>
            `;
            this.elements.chatMessages.appendChild(welcomeDiv);
            
            // Initialize new session
            await this.initSession();
        }
    }
    
    showEscalationModal() {
        this.elements.escalationModal.classList.add('active');
        this.elements.escalationReason.value = '';
        this.elements.escalationPriority.value = 'medium';
    }
    
    hideEscalationModal() {
        this.elements.escalationModal.classList.remove('active');
    }
    
    async escalateToHuman() {
        const reason = this.elements.escalationReason.value.trim();
        const priority = this.elements.escalationPriority.value;
        
        if (!reason) {
            alert('Please provide a reason for escalation.');
            return;
        }
        
        if (!this.sessionId) {
            alert('No active session. Please start a new conversation.');
            return;
        }
        
        try {
            const response = await fetch(`/api/chat/escalate/${this.sessionId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ reason, priority })
            });
            
            if (response.ok) {
                const data = await response.json();
                this.hideEscalationModal();
                this.addSystemMessage(data.data.message);
                this.elements.escalateButton.disabled = true;
                this.elements.escalateButton.textContent = 'Escalated';
            } else {
                alert('Failed to escalate. Please try again.');
            }
        } catch (error) {
            console.error('Failed to escalate:', error);
            alert('Connection error. Please try again.');
        }
    }
    
    setStatus(status) {
        const statusConfig = {
            connected: { text: 'Connected', class: '' },
            error: { text: 'Connection Error', class: 'offline' },
            connecting: { text: 'Connecting...', class: '' }
        };
        
        const config = statusConfig[status] || statusConfig.error;
        this.elements.statusText.textContent = config.text;
        this.elements.statusIndicator.className = `status-indicator ${config.class}`;
    }
    
    generateUserId() {
        // Generate a simple user ID for the session
        const stored = localStorage.getItem('userId');
        if (stored) return stored;
        
        const userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('userId', userId);
        return userId;
    }
}

// Initialize the chat app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
});