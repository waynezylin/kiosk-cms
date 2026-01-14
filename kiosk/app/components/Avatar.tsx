'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { speakText, cancelSpeech } from '../lib/speechSynthesis';

interface AvatarProps {
  kioskId: number;
  onClose: () => void;
  backendUrl: string;
}

interface Message {
  id?: number;
  sender: 'user' | 'avatar';
  message_text: string;
  timestamp?: string;
}

export default function Avatar({ kioskId, onClose, backendUrl }: AvatarProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechAvailable, setSpeechAvailable] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Start avatar session on mount
  useEffect(() => {
    const startSession = async () => {
      try {
        const response = await fetch(`${backendUrl}/kiosk/${kioskId}/avatar/session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kiosk_id: kioskId }),
        });
        if (response.ok) {
          const data = await response.json();
          setSessionId(data.id);

          // Add greeting message
          const greetingText = 'Hello! I am your virtual assistant. How can I help you today?';
          setMessages([
            {
              sender: 'avatar',
              message_text: greetingText,
            },
          ]);
          
          // Speak greeting after a brief delay
          setTimeout(() => {
            speakMessage(greetingText);
          }, 500);
        }
      } catch (error) {
        console.error('Error starting avatar session:', error);
      }
    };

    startSession();
  }, [kioskId, backendUrl]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Cleanup speech on unmount
  useEffect(() => {
    return () => {
      cancelSpeech();
    };
  }, []);

  const speakMessage = useCallback((text: string) => {
    setIsSpeaking(true);
    speakText(text, {
      rate: 0.9,
      pitch: 1,
      volume: 1,
      onStart: () => {
        console.log('Avatar speech started');
        setIsSpeaking(true);
        setSpeechAvailable(true);
      },
      onEnd: () => {
        console.log('Avatar speech ended');
        setIsSpeaking(false);
      },
      onError: (error) => {
        console.error('Avatar speech error:', error);
        setIsSpeaking(false);
        
        // Only mark as unavailable on repeated failures
        if (
          error.includes('synthesis-failed') ||
          error.includes('network') ||
          error.includes('audio')
        ) {
          setSpeechAvailable(false);
        }
      },
    });
  }, []);

  const handleSendMessage = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!inputValue.trim() || !sessionId || isLoading) return;

      const userMessage: Message = {
        sender: 'user',
        message_text: inputValue,
      };

      const messageToSend = inputValue;
      setMessages((prev) => [...prev, userMessage]);
      setInputValue('');
      setIsLoading(true);

      try {
        // Send message to backend
        await fetch(`${backendUrl}/kiosk/avatar/message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            sender: 'user',
            message_text: messageToSend,
          }),
        });

        // Generate avatar response (simple pattern-based)
        const response = generateAvatarResponse(messageToSend);

        // Log avatar response
        await fetch(`${backendUrl}/kiosk/avatar/message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            sender: 'avatar',
            message_text: response,
          }),
        });

        setMessages((prev) => [
          ...prev,
          {
            sender: 'avatar',
            message_text: response,
          },
        ]);

        // Speak the response (if speech is available)
        if (speechAvailable) {
          speakMessage(response);
        }
      } catch (error) {
        console.error('Error sending message:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [inputValue, sessionId, isLoading, backendUrl, speakMessage, speechAvailable]
  );

  const handleClose = useCallback(async () => {
    if (sessionId) {
      try {
        await fetch(`${backendUrl}/kiosk/avatar/session/${sessionId}/end`, {
          method: 'POST',
        });
      } catch (error) {
        console.error('Error closing session:', error);
      }
    }
    
    // Cancel any ongoing speech
    cancelSpeech();
    onClose();
  }, [sessionId, backendUrl, onClose]);

  const handleRepeatLastMessage = useCallback(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.sender === 'avatar' && speechAvailable) {
        speakMessage(lastMessage.message_text);
      }
    }
  }, [messages, speakMessage, speechAvailable]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-lg">
              🤖
            </div>
            <div>
              <h2 className="font-bold text-lg">Virtual Assistant</h2>
              <p className="text-sm opacity-90">Kiosk #{kioskId}</p>
              {!speechAvailable && (
                <p className="text-xs opacity-75">퉪 Audio unavailable</p>
              )}
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              <p>Starting conversation...</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs px-4 py-2 rounded-lg ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-900 border border-gray-200'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{msg.message_text}</p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t bg-white p-4">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type your message..."
              disabled={isLoading || !sessionId}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 text-black"
            />
            <button
              type="submit"
              disabled={isLoading || !sessionId || !inputValue.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <span className="inline-block animate-spin">⏳</span>
                  Loading
                </>
              ) : (
                <>
                  <span>Send</span>
                  <span>✓</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleRepeatLastMessage}
              disabled={isSpeaking || messages.length === 0 || messages[messages.length - 1]?.sender !== 'avatar' || !speechAvailable}
              className="px-4 py-2 bg-gray-300 hover:bg-gray-400 disabled:opacity-50 text-gray-900 rounded-lg font-medium transition-colors"
              title={speechAvailable ? 'Repeat last message' : 'Audio not available'}
            >
              {isSpeaking ? '🔊' : '🔇'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function generateAvatarResponse(userMessage: string): string {
  const lowerMessage = userMessage.toLowerCase();

  // Simple pattern-based responses
  const responses: { [key: string]: string } = {
    hello: 'Hello! How can I assist you today?',
    hi: 'Hi there! What can I help you with?',
    help: 'I can help you with information about this kiosk, answer questions, or have a conversation. What would you like to know?',
    thank: 'You are welcome! Is there anything else I can help you with?',
    bye: 'Goodbye! Have a great day!',
    weather: 'I do not have access to real-time weather data, but I can help with other questions.',
    time: 'I can see the current time on your device. Is there anything else I can help with?',
    default: 'That is interesting! Could you tell me more about that?',
  };

  for (const [keyword, response] of Object.entries(responses)) {
    if (lowerMessage.includes(keyword)) {
      return response;
    }
  }

  return responses.default;
}