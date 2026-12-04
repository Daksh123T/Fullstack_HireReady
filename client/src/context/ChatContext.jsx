import { createContext, useCallback, useContext, useState } from 'react';
import { useAuth } from './AuthContext';
import { sendChatMessage as postChatMessage } from '../services/api';

const ChatContext = createContext(null);

function ChatStateContainer({ children }) {
  const [messages, setMessages] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen((prev) => !prev), []);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  const sendMessage = useCallback(
    async ({ text, page = 'selection', roundInProgress = false }) => {
      const trimmed = String(text || '').trim().slice(0, 500);
      if (!trimmed || sending) return;

      const userMsg = {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };

      const historySnapshot = messages
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const data = await postChatMessage({
          message: trimmed,
          history: historySnapshot,
          page,
          roundInProgress,
        });

        const replyText =
          typeof data?.reply === 'string' && data.reply.trim()
            ? data.reply.trim()
            : "I'm having trouble right now. Please try again in a moment.";

        setMessages((prev) => [
          ...prev,
          {
            id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant',
            text: replyText,
            createdAt: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        const errMsg =
          err?.response?.data?.message ||
          "I'm having trouble right now. Please try again in a moment.";

        setMessages((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            role: 'assistant',
            text: errMsg,
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [messages, sending]
  );

  return (
    <ChatContext.Provider
      value={{
        messages,
        isOpen,
        sending,
        openChat,
        closeChat,
        toggleChat,
        clearChat,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function ChatProvider({ children }) {
  const { user } = useAuth();
  const sessionKey = user?.id || 'guest';

  return <ChatStateContainer key={sessionKey}>{children}</ChatStateContainer>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return ctx;
}
