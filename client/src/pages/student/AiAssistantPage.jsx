import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { Alert } from '../../components/ui/Alert.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card.jsx';
import { chatWithAssistant } from '../../services/aiService.js';
import { extractApiError } from '../../services/api.js';

const MAX_MESSAGE_LENGTH = 500;

const SAMPLE_QUESTIONS = [
  'Where is the university library?',
  'How can I report a maintenance issue?',
  'Where is the examination office?',
  'How can I contact IT support?',
  'What facilities are available on campus?',
  'Where can I get my ID card?',
];

const INITIAL_MESSAGES = [
  {
    id: 'msg-welcome',
    role: 'assistant',
    content:
      'Ask me about university facilities, office hours, or how to report an issue.',
    source: 'system',
    meta: 'Campus Assistant',
    retrievedSources: [],
  },
];

export function AiAssistantPage() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleClearChat = () => {
    setMessages(INITIAL_MESSAGES);
    setInputError('');
  };

  const sendMessage = async (text) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setInputError('Please enter at least 2 characters.');
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setInputError(`Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    setInputError('');
    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      meta: 'You',
    };

    const nextHistory = messages
      .filter((m) => m.id !== 'msg-welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const data = await chatWithAssistant({
        message: trimmed,
        history: nextHistory,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          source: data.source,
          fallbackUsed: Boolean(data.fallbackUsed),
          meta: data.notice || data.analysisLabel || data.source,
          retrievedSources: data.retrievedSources || [],
        },
      ]);
    } catch (err) {
      setInputError(extractApiError(err));
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Campus Assistant
        </h1>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Answers grounded in the official CampusInfo directory.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        <Card className="h-fit lg:col-span-1">
          <CardHeader>
            <CardTitle>Quick Prompts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 p-3.5">
            {SAMPLE_QUESTIONS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isTyping}
                onClick={() => sendMessage(prompt)}
                className="w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-700 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="flex h-[560px] flex-col lg:col-span-3">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Assistant Chat</CardTitle>
              <p className="text-[11px] text-slate-500">
                Grounded in CampusInfo records
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleClearChat}
              disabled={isTyping || messages.length <= 1}
            >
              Clear
            </Button>
          </CardHeader>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] space-y-1.5 rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? 'bg-orange-500 text-white'
                        : 'border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>

                    {!isUser && msg.retrievedSources?.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {msg.retrievedSources.map((src) => (
                          <Badge key={src.title} variant="neutral" className="text-[10px]">
                            {src.title}
                            {src.isSample ? ' (Sample)' : ''}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 text-[10px] ${
                        isUser ? 'text-orange-100' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.meta}</span>
                      {!isUser && msg.fallbackUsed && (
                        <span className="font-medium text-amber-700">
                          Rule-Based Fallback
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start">
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5" aria-label="Assistant is typing">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-3.5"
          >
            {inputError && (
              <Alert variant="error" className="mb-2.5">
                {inputError}
              </Alert>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder="Ask a question..."
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setInputError('');
                }}
                className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
              <Button type="submit" disabled={isTyping}>
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <div className="mt-1 flex justify-end text-[11px] text-slate-400">
              {input.length}/{MAX_MESSAGE_LENGTH}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
