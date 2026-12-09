'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bot,
  Send,
  Sparkles,
  X,
  Maximize2,
  Trash2,
  Loader2,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { BRAND_NAME } from '@/lib/brand';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatbotProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function Chatbot({ isOpen, onOpenChange }: ChatbotProps) {
  const router = useRouter();

  const initialGreeting: ChatMessage = {
    role: 'assistant',
    content:
      `Hi, I’m the **${BRAND_NAME} AI assistant**. Ask me about Form 16, tax regimes, or common tax terms.`
  };

  const [messages, setMessages] = useState<ChatMessage[]>([initialGreeting]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const conversation = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) closeButton.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  const quickPrompts = [
    { label: '⚖️ Old vs New Regime', text: 'Which regime is better for my salary: Old or New?' },
    { label: '💰 Max Deductions', text: 'What deductions can I claim under Section 80C and 80D?' },
    { label: '🏠 HRA Exemption', text: 'How is HRA exemption calculated?' },
    { label: '🗓️ ITR Deadlines', text: 'What is the ITR filing deadline and late fee penalty?' },
  ];

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInputValue('');
    setIsLoading(true);

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: newHistory.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) {
        throw new Error(`Chat API error (${res.status})`);
      }

      const data = await res.json();
      const replyText = data.reply || "I'm sorry, I couldn't generate a response. Please try again.";
      setMessages([...newHistory, { role: 'assistant', content: replyText }]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages([
        ...newHistory,
        {
          role: 'assistant',
          content: 'The assistant is temporarily unavailable. Please try again in a moment.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([initialGreeting]);
  };

  const handleExpandStudio = () => {
    onOpenChange(false);
    router.push('/chat');
  };

  // Simple Markdown renderer for bullet points, bold text, headings
  const renderFormattedText = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-1.5 text-[13.5px] leading-relaxed">
        {lines.map((line, idx) => {
          if (!line.trim()) {
            return <div key={idx} className="h-1.5" />;
          }
          if (line.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-bold text-slate-900 text-sm mt-2 mb-1 flex items-center gap-1.5">
                {line.replace('### ', '')}
              </h4>
            );
          }
          if (line.startsWith('**') && line.endsWith('**')) {
            return (
              <p key={idx} className="font-bold text-slate-800">
                {line.replace(/\*\*/g, '')}
              </p>
            );
          }
          if (line.startsWith('- ') || line.startsWith('* ')) {
            const raw = line.substring(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-1">
                <span className="text-indigo-600 font-bold shrink-0 mt-0.5">•</span>
                <span dangerouslySetInnerHTML={{
                  __html: raw.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                }} />
              </div>
            );
          }
          return (
            <p
              key={idx}
              dangerouslySetInnerHTML={{
                __html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Floating Trigger FAB */}
        <motion.button
          hidden={isOpen}
          type="button"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onOpenChange(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 py-3.5 rounded-full shadow-[0_12px_32px_rgba(15,23,42,0.35)] border border-white/20 hover:shadow-indigo-500/25 transition-all group"
          aria-label={`Open ${BRAND_NAME} AI Assistant`}
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-orange to-brand-orange-light flex items-center justify-center text-brand-deep shadow-sm shrink-0">
            <Sparkles size={16} className="group-hover:rotate-12 transition-transform duration-300" />
          </div>
          <span className="hidden pr-1 text-sm font-semibold sm:block">AI assistant</span>
        </motion.button>

      {/* Interactive Chat Drawer Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="region"
            aria-labelledby="public-chat-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') onOpenChange(false);
            }}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-x-3 bottom-3 z-50 flex h-[600px] max-h-[85dvh] flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl sm:right-5 sm:bottom-5 sm:left-auto sm:w-[420px]"
          >
            {/* Header */}
            <div className="shrink-0 bg-brand-deep p-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-inner">
                    <Bot size={20} />
                  </div>
                  <div>
                    <h2 id="public-chat-title" className="text-sm font-bold">{BRAND_NAME} AI assistant</h2>
                    <p className="text-xs text-slate-300">General tax questions</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-slate-300">
                  <button
                    onClick={handleExpandStudio}
                    aria-label="Open full AI studio"
                    className="p-1.5 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Maximize2 size={15} />
                  </button>
                  <button
                    onClick={handleClearChat}
                    aria-label="Clear conversation"
                    className="p-1.5 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                  <button
                    ref={closeButton}
                    onClick={() => onOpenChange(false)}
                    aria-label="Close assistant"
                    className="p-1.5 rounded-lg hover:bg-white/10 hover:text-white transition-colors ml-1"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

            </div>

            {/* Messages Area */}
            <div ref={conversation} role="log" aria-label="Conversation" className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5 border border-indigo-200/50">
                      <Bot size={15} />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] p-3.5 rounded-2xl shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-white border border-slate-200/80 text-slate-800 rounded-bl-none'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      renderFormattedText(msg.content)
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex gap-2.5 items-start">
                  <div className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-200/50">
                    <Bot size={15} />
                  </div>
                  <div className="bg-white border border-slate-200/80 text-slate-600 p-3.5 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-indigo-600" />
                    <span className="text-xs font-medium text-slate-500">{BRAND_NAME} AI analyzing tax laws...</span>
                  </div>
                </div>
              )}

            </div>

            {/* Quick Prompt Chips (when few messages) */}
            {messages.length <= 2 && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-200/50 bg-slate-100/70 px-3.5 py-2">
                {quickPrompts.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q.text)}
                    disabled={isLoading}
                    className="inline-flex items-center text-xs font-medium bg-white text-slate-700 hover:text-indigo-600 hover:border-indigo-200 px-3 py-1.5 rounded-full border border-slate-200/80 shadow-2xs transition-all shrink-0 active:scale-95"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-white border-t border-slate-200/80 shrink-0"
            >
              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-2xl px-3.5 py-1.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:bg-white transition-all shadow-inner">
                <input
                  type="text"
                  aria-label="Your tax question"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask a tax question"
                  disabled={isLoading}
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  aria-label="Send question"
                  disabled={!inputValue.trim() || isLoading}
                  className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  <Send size={15} />
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
                <span>Keep PAN, OTPs, and documents out of chat.</span>
                <button
                  type="button"
                  onClick={handleExpandStudio}
                  className="text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-0.5"
                >
                  Full AI Studio <ChevronRight size={10} />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
