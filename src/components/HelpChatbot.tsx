import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const STORAGE_KEY = 'bmck_chat_history_v1';

interface ParsedRouteLink {
  label: string;
  route: string;
}

function extractInternalLinks(text: string): ParsedRouteLink[] {
  const seen = new Set<string>();
  const results: ParsedRouteLink[] = [];
  const mdRegex = /\[([^\]]+)\]\((\/(?:tool|category|tools|categories|about|contact|faq|help|dashboard|favorites|recent)[^)\s]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = mdRegex.exec(text)) !== null) {
    const label = match[1].trim();
    const route = match[2].trim();
    if (!seen.has(route)) {
      seen.add(route);
      results.push({ label, route });
    }
  }
  return results.slice(0, 4);
}

function renderInlineFormatting(
  line: string,
  onNavigate: (to: string) => void
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex =
    /(\[([^\]]+)\]\((\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      const linkText = match[2];
      const linkRoute = match[3];
      nodes.push(
        <button
          key={`lnk-${keyIdx++}`}
          type="button"
          onClick={() => onNavigate(linkRoute)}
          className="inline-flex items-center gap-0.5 font-semibold text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:text-blue-800 dark:hover:text-blue-300 cursor-pointer text-left"
        >
          <span>{linkText}</span>
        </button>
      );
    } else if (match[4]) {
      nodes.push(
        <strong key={`bld-${keyIdx++}`} className="font-semibold text-slate-900 dark:text-white">
          {match[4]}
        </strong>
      );
    } else if (match[5]) {
      nodes.push(
        <code
          key={`cod-${keyIdx++}`}
          className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-[11px]"
        >
          {match[5]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

function FormattedAssistantText({
  text,
  onNavigate,
}: {
  text: string;
  onNavigate: (to: string) => void;
}) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-800 dark:text-slate-100 break-words">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        return <p key={i}>{renderInlineFormatting(line, onNavigate)}</p>;
      })}
    </div>
  );
}

export function HelpChatbot() {
  const { lang, path, navigate, tools } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages, loading]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const currentTool = useMemo(() => {
    if (!path.startsWith('/tool/')) return null;
    const slug = path.replace('/tool/', '');
    return tools.find((item) => item.slug === slug) || null;
  }, [path, tools]);

  const quickPrompts = useMemo(() => {
    if (lang === 'as') {
      return [
        'Image to PDF ক্ৰপ আৰু পৰিষ্কাৰ কেনেকৈ কৰে?',
        'GST ইনভইচ আৰু UPI QR ক’ত পাম?',
        'ফটো 50KB-ৰ তলত কেনেকৈ কমাব পাৰি?',
        'এই ৱেবছাইটত কি কি সঁজুলি আছে?',
      ];
    }
    return [
      'How do I crop & clean scans in Image to PDF?',
      'Where can I make a GST Invoice with UPI QR?',
      'How to compress an image under 50KB?',
      'Guide me through all tool categories',
    ];
  }, [lang]);

  const handleNavigateFromChat = (route: string) => {
    navigate(route);
    if (window.innerWidth < 640) {
      setOpen(false);
    }
  };

  const sendMessage = async (textToSend?: string, overrideHistory?: ChatMsg[]) => {
    const cleanText = (textToSend ?? input).trim();
    if (!cleanText || loading) return;

    const baseMessages = overrideHistory ?? messages;
    const nextUserMsg: ChatMsg = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: cleanText,
    };
    const updatedMessages = [...baseMessages, nextUserMsg];

    setMessages(updatedMessages);
    if (textToSend === undefined) setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          currentPath: path,
          messages: updatedMessages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Assistant service unavailable.');
      }

      const assistantMsg: ChatMsg = {
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: data.reply || '',
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach assistant service. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRetryLast = () => {
    if (loading) return;
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const targetMsg = messages[actualIdx];
    const priorHistory = messages.slice(0, actualIdx);
    sendMessage(targetMsg.text, priorHistory);
  };

  const handleClear = () => {
    setMessages([]);
    setError(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 no-print flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="BLUEMOON Help Assistant"
          className="w-[min(410px,calc(100vw-2rem))] h-[min(560px,calc(100vh-5.5rem))] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1528] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                {lang === 'as' ? 'BLUEMOON সহায় চেটবট' : 'BLUEMOON Guide & Help Chat'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {currentTool
                  ? `${lang === 'as' ? 'বৰ্তমান সঁজুলি' : 'Viewing'}: ${
                      lang === 'as' ? currentTool.nameAs : currentTool.nameEn
                    }`
                  : lang === 'as'
                  ? 'যিকোনো প্ৰশ্ন বা সঁজুলি সহায়ৰ বাবে সুধক'
                  : 'Ask any question · Tool & business guide'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  title={lang === 'as' ? 'নতুন চেট' : 'New chat'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'as' ? 'বন্ধ কৰক' : 'Close assistant'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091122] p-3.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                  {lang === 'as'
                    ? 'নমস্কাৰ! মই BLUEMOON CK ENTERPRISES-ৰ সহায়িকা। যিকোনো প্ৰশ্ন সোধক অথবা কোনটো সঁজুলিয়ে কি কাম কৰে আৰু ক’ত পাব সেয়া জানিবলৈ তলত লিখক।'
                    : 'Hello! I am the BLUEMOON CK ENTERPRISES Assistant. Ask me any question or let me guide you to the right tool and how to use it.'}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {lang === 'as' ? 'দ্ৰুত প্ৰশ্ন বাছনি কৰক' : 'Quick Questions'}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 hover:border-blue-700 dark:hover:border-blue-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const links = msg.role === 'assistant' ? extractInternalLinks(msg.text) : [];
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 ${
                        msg.role === 'user'
                          ? 'bg-blue-700 text-white text-[13px] leading-relaxed'
                          : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091122]'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      ) : (
                        <FormattedAssistantText text={msg.text} onNavigate={handleNavigateFromChat} />
                      )}
                    </div>

                    {links.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[90%]">
                        {links.map((lnk) => (
                          <button
                            key={lnk.route}
                            type="button"
                            onClick={() => handleNavigateFromChat(lnk.route)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>{lnk.label}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091122] px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'as' ? 'উত্তৰ প্ৰস্তুত কৰি থকা হৈছে...' : 'Preparing answer...'}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 space-y-2">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={handleRetryLast}
                  className="px-3 py-1.5 rounded-md bg-red-700 hover:bg-red-800 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'as' ? 'পুনৰ চেষ্টা কৰক' : 'Try Again'}
                </button>
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D172B] flex items-end gap-2 shrink-0"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                lang === 'as'
                  ? 'আপোনাৰ প্ৰশ্ন লিখক (অসমীয়া বা ইংৰাজীত)...'
                  : 'Ask anything or ask where a tool is...'
              }
              className="flex-1 resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-700 max-h-24"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={lang === 'as' ? 'পঠিয়াওক' : 'Send message'}
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Compact Single Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={lang === 'as' ? 'সহায় চেটবট খোলক' : 'Open Help Chatbot'}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {open ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
        <span>{lang === 'as' ? 'সহায় চেট' : 'Help Chat'}</span>
      </button>
    </div>
  );
}
