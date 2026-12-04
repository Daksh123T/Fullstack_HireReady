import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { useDrive } from '../context/DriveContext';

const QUICK_SUGGESTIONS = [
  'How is my selection probability calculated?',
  'Tips for Tell me about yourself',
  'Explain normalization in DBMS',
  'How do I improve my aptitude score?',
];

const MAX_CHARS = 500;

const resolvePageContext = (pathname, completedRounds) => {
  if (pathname.startsWith('/round/aptitude')) {
    return {
      page: 'aptitude',
      roundInProgress: !completedRounds?.aptitude,
    };
  }
  if (pathname.startsWith('/round/technical')) {
    return {
      page: 'technical',
      roundInProgress: !completedRounds?.technical,
    };
  }
  if (pathname.startsWith('/round/hr')) {
    return {
      page: 'hr',
      roundInProgress: false,
    };
  }
  if (pathname.startsWith('/result')) {
    return { page: 'result', roundInProgress: false };
  }
  if (pathname.startsWith('/progress')) {
    return { page: 'progress', roundInProgress: false };
  }
  return { page: 'selection', roundInProgress: false };
};

const renderInlineBold = (text) => {
  const segments = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return segments.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
};

function FormattedMessage({ text }) {
  const lines = String(text || '').split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }

        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span
                className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500"
                aria-hidden="true"
              />
              <span>{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export default function ChatWidget() {
  const { pathname } = useLocation();
  const { completedRounds } = useDrive();
  const { messages, isOpen, sending, toggleChat, closeChat, clearChat, sendMessage } =
    useChat();

  const [draft, setDraft] = useState('');
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const { page, roundInProgress } = useMemo(
    () => resolvePageContext(pathname, completedRounds),
    [pathname, completedRounds]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isOpen, messages, sending]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    await sendMessage({ text: trimmed, page, roundInProgress });
  };

  const handleChipClick = async (chipText) => {
    if (sending) return;
    await sendMessage({ text: chipText, page, roundInProgress });
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {/* Floating Chat Panel (360px desktop, full width on mobile) */}
      <div
        role="dialog"
        aria-label="HireReady Assistant"
        aria-hidden={!isOpen}
        className={`fixed inset-x-3 bottom-20 sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-[360px] origin-bottom-right flex flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl transition-all duration-300 ease-out ${
          isOpen
            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
            : 'pointer-events-none translate-y-4 scale-95 opacity-0'
        }`}
        style={{ maxHeight: 'min(540px, calc(100vh - 7.5rem))' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-3.5 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
              <Sparkles className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold leading-tight text-white">
                HireReady Assistant
              </h2>
              <p className="truncate text-[11px] text-indigo-100">
                {roundInProgress
                  ? `Timed ${page} round • Concepts only`
                  : 'Placement & platform guide'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearChat}
                title="Clear chat"
                aria-label="Clear chat"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-indigo-100 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={closeChat}
              aria-label="Close chat"
              className="rounded-lg p-1.5 text-indigo-100 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrolling Message List */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto bg-slate-50/70 px-4 py-4 space-y-3"
          style={{ minHeight: '280px' }}
        >
          {messages.length === 0 ? (
            <div className="space-y-4 py-2">
              <div className="rounded-xl border border-indigo-100 bg-white p-3.5 text-xs leading-relaxed text-slate-600 shadow-xs">
                <p className="font-semibold text-indigo-700">
                  Hi! Need help preparing?
                </p>
                <p className="mt-1">
                  Ask me about Aptitude, DBMS/OS/DSA/OOP concepts, HR interviews,
                  resumes, or how HireReady scoring works.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quick suggestions
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_SUGGESTIONS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleChipClick(chip)}
                      className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-left text-xs font-medium text-indigo-700 hover:border-indigo-400 hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      isUser
                        ? 'rounded-br-sm bg-indigo-600 text-white'
                        : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-xs'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                        {msg.text}
                      </p>
                    ) : (
                      <FormattedMessage text={msg.text} />
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Typing Indicator */}
          {sending && (
            <div className="flex justify-start">
              <div
                aria-label="Assistant is typing"
                className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3 shadow-xs"
              >
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 bg-white p-3"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={MAX_CHARS}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask a placement or HireReady question..."
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300 transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          {draft.length > 380 && (
            <p className="mt-1 text-right text-[10px] text-slate-400">
              {draft.length}/{MAX_CHARS}
            </p>
          )}
        </form>
      </div>

      {/* Fixed Bottom-Right Round Chat Toggle Button */}
      <button
        type="button"
        onClick={toggleChat}
        aria-label={isOpen ? 'Close HireReady Assistant' : 'Open HireReady Assistant'}
        aria-expanded={isOpen}
        className="flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/30 hover:from-indigo-700 hover:to-blue-700 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}
