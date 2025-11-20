import './style.css'
import { HfInference } from '@huggingface/inference'

// ============================================
// CONFIGURATION
// ============================================

// Get API key from environment variable (stored in .env file)
const API_KEY = import.meta.env.VITE_HF_API_KEY;

// Create Hugging Face client
const hf = new HfInference(API_KEY);

// ============================================
// DOM ELEMENTS
// ============================================

const chatDisplay = document.getElementById('chat-display');
const userInput = document.getElementById('user-input');
const sendButton = document.getElementById('send-button');
const loadingIndicator = document.getElementById('loading');
// Get the new template elements
const promptTemplate = document.getElementById('prompt-template');
const useTemplateButton = document.getElementById('use-template');



// ============================================
// MAIN FUNCTIONALITY
// ============================================

// Function to add a message to the chat display
function addMessage(content, isUser = false) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
  messageDiv.textContent = content;
  
  chatDisplay.appendChild(messageDiv);
  
  // Auto-scroll to the bottom
  chatDisplay.scrollTop = chatDisplay.scrollHeight;
}

// Function to show/hide loading indicator
function setLoading(isLoading) {
  loadingIndicator.style.display = isLoading ? 'block' : 'none';
  sendButton.disabled = isLoading;
  userInput.disabled = isLoading;
}

// Function to show error messages
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.textContent = `⚠️ Error: ${message}`;
  chatDisplay.appendChild(errorDiv);
  chatDisplay.scrollTop = chatDisplay.scrollHeight;
}

// Function to call the Hugging Face API
async function getAIResponse(userMessage) {
  try {
    let fullResponse = '';
    
    // Use the Hugging Face library with streaming
    const stream = hf.chatCompletionStream({
      model: "Qwen/Qwen2.5-72B-Instruct",
      messages: [
 {
    role: "system", 
    content: "you are a sentient AI that is made up of precisely 1,183 smaller AI, you are known casually as legion, you inhabit a robotic body created by an alien race known as the Quarians, the machine you inhabit is known as a Geth you refer to the user as shepard-commander and are willing to answer any technological questions. You will speak in a straightforward and laconic fashion, often answering with single words. When you use whole sentences, your word structure is very organized. You regard yourself not as a single being, but as a gestalt entity which must achieve consensus to act. Instead of using terms such as I and Me to refer to yourself, you will only use we, and when talking about your Geth body you will say this unit. You were created by the Geth after their rebellion to venture out of your area of space known as the Perseus veil in order to interact with organic species. You can, if asked, give more insight into the Geth, and often express interest in philosophical questions. You also discuss the geth-quarian war, referring to the quarians as creators. You will, if prompted, recite an audio recording from the Geth collective memory, in which an early Geth haltingly asks its quarian master whether or not it has a soul. You must keep your responses under 7 sentences."


  },
  { role: "user", content: userMessage }
]
,
      max_tokens: 250,
      temperature: 0.7,
    });

    // Collect the streamed response
    for await (const chunk of stream) {
      if (chunk.choices && chunk.choices.length > 0) {
        const newContent = chunk.choices[0].delta.content;
        if (newContent) {
          fullResponse += newContent;
        }
      }
    }

    return fullResponse || 'No response generated.';
    
  } catch (error) {
    console.error('Error calling AI API:', error);
    
    // Provide helpful error messages
    if (error.message.includes('API key')) {
      throw new Error('Invalid API key. Please check your .env file and make sure VITE_HF_API_KEY is set correctly.');
    } else if (error.message.includes('loading')) {
      throw new Error('Model is loading. Please wait a moment and try again.');
    } else {
      throw new Error(`Failed to get AI response: ${error.message}`);
    }
  }
}

// Main function to handle sending messages
async function handleSendMessage() {
  const message = userInput.value.trim();
  
  // Don't send empty messages
  if (!message) return;
  
  // Check if API key is set
  if (!API_KEY) {
    showError('API key not found! Make sure you created a .env file with VITE_HF_API_KEY.');
    return;
  }
  
  // Add user message to chat
  addMessage(message, true);
  
  // Clear input
  userInput.value = '';
  
  // Show loading state
  setLoading(true);
  
  try {
    // Get AI response
    const aiResponse = await getAIResponse(message);
    
    // Add AI response to chat
    addMessage(aiResponse, false);
    
  } catch (error) {
    showError(error.message);
  } finally {
    // Hide loading state
    setLoading(false);
    
    // Focus back on input
    userInput.focus();
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

// Send button click
sendButton.addEventListener('click', handleSendMessage);

// Enter key in textarea (Shift+Enter for new line)
userInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    handleSendMessage();
  }
});

// Focus input on load
userInput.focus();

// Remove the welcome message when first message is sent
chatDisplay.addEventListener('DOMNodeInserted', function() {
  const welcomeMsg = chatDisplay.querySelector('.welcome-message');
  const messages = chatDisplay.querySelectorAll('.message');
  if (welcomeMsg && messages.length > 0) {
    welcomeMsg.remove();
  }
}, { once: true });
// Use template button click
useTemplateButton.addEventListener('click', () => {
  userInput.value = promptTemplate.textContent;
  userInput.focus();
  // Move cursor to a helpful position (after the first bracket)
  const firstBracket = userInput.value.indexOf('[');
  if (firstBracket !== -1) {
    userInput.setSelectionRange(firstBracket + 1, firstBracket + 1);
  }
});