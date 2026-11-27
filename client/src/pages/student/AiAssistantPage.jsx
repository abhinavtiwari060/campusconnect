import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, User } from 'lucide-react';
import { Alert } from '../../components/ui/Alert.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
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
      'Hello! Ask me about university facilities, departments, timings, or how to report a maintenance issue. My answers are grounded directly in the CampusInfo directory.',
    source: 'system',
    meta: 'Ready',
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
      setInputError('Please enter a question (at least 2 characters).');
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          AI Campus Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Retrieval-grounded assistant powered by Gemini AI and the campus directory.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <CardTitle>Sample Questions</CardTitle>
            </div>
            <CardDescription>Tap a question to ask the assistant</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {SAMPLE_QUESTIONS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isTyping}
                onClick={() => sendMessage(prompt)}
                className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-slate-900 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="flex h-[580px] flex-col lg:col-span-3">
          <CardHeader className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <CardTitle>CampusConnect Assistant</CardTitle>
                <CardDescription>
                  Answers strictly from CampusInfo records with safe fallback
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="info">Grounded Chat</Badge>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleClearChat}
                disabled={isTyping || messages.length <= 1}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Chat
              </Button>
            </div>
          </CardHeader>

          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isUser
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {isUser ? (
                      <User className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Bot className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    )}
                  </div>
                  <div
                    className={`max-w-[82%] space-y-2 rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                      isUser
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.content}</p>

                    {!isUser && msg.retrievedSources?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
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
                        isUser ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      <span>{msg.meta}</span>
                      {!isUser && msg.fallbackUsed && (
                        <span className="font-semibold text-amber-700">
                          Rule-Based Fallback
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white">
                  <Bot className="h-4 w-4 text-blue-700" aria-hidden="true" />
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-center gap-1.5" aria-label="Assistant is typing">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:120ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:240ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-4"
          >
            {inputError && (
              <Alert variant="error" className="mb-3">
                {inputError}
              </Alert>
            )}
            <div className="flex items-center gap-2.5">
              <input
                type="text"
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder="Ask about campus facilities, departments, or reporting steps..."
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setInputError('');
                }}
                className="h-10 flex-1 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <Button type="submit" disabled={isTyping}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
            <div className="mt-1.5 flex justify-end text-[11px] text-slate-400">
              {input.length}/{MAX_MESSAGE_LENGTH} characters
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
