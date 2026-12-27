import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { sendAssistantMessage } from '../services/assistantService.js';
import { cn } from '../utils/cn.js';
import { extractApiErrors } from '../utils/errorUtils.js';

const MAX_MESSAGE_LENGTH = 1000;
const MAX_ASSISTANT_HISTORY_LENGTH = 6000;
const MAX_HISTORY_MESSAGES = 20;

const SUGGESTIONS = [
  'Summarize my last 7 days',
  'What affects fasting glucose?',
  'Balanced snack ideas',
  'Questions to ask my doctor',
];

/**
 * Renders inline **bold** segments safely as React elements (no dangerouslySetInnerHTML).
 */
function InlineText({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={index} className="font-semibold text-ink">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

/**
 * Renders assistant replies cleanly as paragraphs and simple bullet lists
 * without using dangerouslySetInnerHTML.
 */
function FormattedMessage({ content }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" />;
        }

        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span
                className="w-1.5 h-1.5 rounded-full bg-brand mt-2 shrink-0"
                aria-hidden="true"
              />
              <span>
                <InlineText text={bulletMatch[1]} />
              </span>
            </div>
          );
        }

        return (
          <p key={index}>
            <InlineText text={trimmed} />
          </p>
        );
      })}
    </div>
  );
}

function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const endRef = useRef(null);
  const inputRef = useRef(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    inputRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen]);

  const submitPrompt = async (rawText) => {
    const trimmed = (rawText || '').trim();
    if (!trimmed || sendingRef.current) {
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setErrorMessage(`Please keep your message under ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    sendingRef.current = true;
    setErrorMessage('');
    setInputValue('');

    const nextMessages = [
      ...messages,
      { role: 'user', content: trimmed },
    ].slice(-MAX_HISTORY_MESSAGES);

    setMessages(nextMessages);
    setIsSending(true);

    try {
      const payloadMessages = nextMessages.map((msg) => ({
        role: msg.role,
        content:
          msg.role === 'assistant'
            ? msg.content.slice(0, MAX_ASSISTANT_HISTORY_LENGTH)
            : msg.content,
      }));

      const response = await sendAssistantMessage({
        messages: payloadMessages,
        includeContext,
      });

      const reply = response?.data?.reply;
      if (reply) {
        setMessages((prev) =>
          [...prev, { role: 'assistant', content: reply }].slice(
            -MAX_HISTORY_MESSAGES
          )
        );
      }
    } catch (error) {
      const { message, fieldErrors } = extractApiErrors(
        error,
        'Unable to get a response from the AI assistant.'
      );
      const firstFieldError = Object.values(fieldErrors)[0];
      setErrorMessage(firstFieldError || message);
    } finally {
      sendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitPrompt(inputValue);
  };

  const handleInputKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(inputValue);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setErrorMessage('');
    setInputValue('');
    inputRef.current?.focus();
  };

  return (
    <>
      {/* Floating launcher button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Sweety AI health assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-dark text-white px-4 h-12 shadow-lg transition-colors duration-150 cursor-pointer"
        >
          <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline text-sm font-semibold">
            Ask Sweety AI
          </span>
        </button>
      )}

      {/* Floating chat panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Sweety AI health assistant"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 sm:w-[400px] h-[min(580px,calc(100vh-2rem))] rounded-2xl bg-surface border border-line flex flex-col overflow-hidden"
          style={{ boxShadow: 'var(--shadow-modal)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-brand text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight truncate">
                  Sweety Assistant
                </h2>
                <p className="text-[11px] text-white/80 leading-tight mt-0.5">
                  Health education · Powered by Groq
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isSending}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI assistant"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Safety notice + context toggle */}
          <div className="px-4 py-2.5 bg-app-bg border-b border-line space-y-2 shrink-0">
            <p className="flex items-start gap-2 text-[11px] text-muted leading-snug">
              <ShieldAlert
                className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                General health information only — not medical advice, diagnosis,
                or treatment.
              </span>
            </p>

            <label className="inline-flex items-center gap-2 text-xs text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="rounded border-line accent-brand cursor-pointer"
              />
              <span>Include my 7-day summary stats (no email or name)</span>
            </label>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-surface">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-2">
                <div className="rounded-xl bg-brand-soft border border-brand-border p-3.5 text-sm text-ink leading-relaxed">
                  Hi! Ask me anything about blood glucose tracking, nutrition
                  habits, reading timing, or preparing questions for your doctor.
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted">
                    Quick questions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => submitPrompt(suggestion)}
                        disabled={isSending}
                        className="text-left text-xs font-medium px-3 py-1.5 rounded-full border border-line bg-app-bg text-ink hover:border-brand hover:text-brand-dark hover:bg-brand-soft transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg, index) => (
                <div
                  key={`${msg.role}-${index}`}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm',
                      msg.role === 'user'
                        ? 'bg-brand text-white rounded-br-md'
                        : 'bg-app-bg border border-line text-ink rounded-bl-md'
                    )}
                  >
                    {msg.role === 'assistant' ? (
                      <FormattedMessage content={msg.content} />
                    ) : (
                      <p className="whitespace-pre-wrap break-words leading-relaxed">
                        {msg.content}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-app-bg border border-line px-3.5 py-2.5 text-xs text-muted">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" aria-hidden="true" />
                  Thinking...
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-error/25 bg-error-soft px-3 py-2.5 text-xs text-error"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-line bg-surface shrink-0 space-y-1.5"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                rows={1}
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (errorMessage) {
                    setErrorMessage('');
                  }
                }}
                onKeyDown={handleInputKeyDown}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={isSending}
                placeholder="Ask a health or glucose question..."
                aria-label="Message Sweety Assistant"
                className="flex-1 resize-none max-h-24 rounded-xl border border-line bg-app-bg px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/75 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={isSending || !inputValue.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-brand hover:bg-brand-dark text-white transition-colors shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between px-1 text-[11px] text-muted">
              <span>Enter to send · Shift+Enter for new line</span>
              <span className="tabular-nums">
                {inputValue.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </section>
      )}
    </>
  );
}

export default AssistantWidget;
