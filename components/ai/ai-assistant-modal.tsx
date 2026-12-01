'use client'

import {
  ArrowUp,
  Bot,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AiComparisonTable } from './ai-comparison-table'
import { AiPropertyCard } from './ai-property-card'
import type { AiPropertyRecommendation } from '@/lib/ai/gemini-service'
import { cn } from '@/lib/utils'

export interface ChatMessageUI {
  id: string
  role: 'user' | 'assistant'
  content: string
  properties?: AiPropertyRecommendation[]
  comparison?: any
  timestamp: string
}

const SUGGESTED_QUERIES = [
  'Find boys PG near BMSCE under ₹10,000',
  'Show girls PGs with Wi-Fi and food facilities',
  'Compare Paradise Boys PG and Basavanagudi Coliving',
  'Recommend affordable PGs near Ramaiah (RIT)',
  'Find a PG with two-sharing rooms near RVCE',
]

interface AiAssistantModalProps {
  isOpen: boolean
  onClose: () => void
  initialQuery?: string
}

export function AiAssistantModal({ isOpen, onClose, initialQuery }: AiAssistantModalProps) {
  const [messages, setMessages] = useState<ChatMessageUI[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '👋 **Hello! I am your PG AI Assistant.**\n\nI can help you find verified student accommodations across Bangalore campuses (BMSCE, RVCE, Ramaiah, PESU, BIT, DSCE, Christ, Jain). Ask me about:\n- 📍 **Recommendations by college, budget & gender**\n- ⚖️ **Side-by-side PG comparisons**\n- 📋 **Summaries of facilities, food & verified student reviews**\n\nHow can I help you today?',
      timestamp: 'Just now',
    },
  ])

  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isOpen, isLoading])

  // Focus input and handle initial query when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150)
      if (initialQuery && initialQuery.trim()) {
        sendMessage(initialQuery.trim())
      }
    }
  }, [isOpen, initialQuery])

  async function sendMessage(textToSend?: string) {
    const text = textToSend || input
    if (!text || !text.trim() || isLoading) return

    const userMessage: ChatMessageUI = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text.trim(),
      timestamp: 'Just now',
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Build lightweight conversation history for backend context
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }))

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), history }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to get recommendation from AI Assistant')
      }

      const assistantMessage: ChatMessageUI = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        properties: data.properties || [],
        comparison: data.comparison,
        timestamp: 'Just now',
      }

      setMessages((prev) => [...prev, assistantMessage])
    } catch (err: any) {
      const errorMessage: ChatMessageUI = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ ${err.message || 'Sorry, I encountered an issue while searching. Please try asking again in a different way.'}`,
        timestamp: 'Just now',
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  function handleResetChat() {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content:
          '✨ **Chat reset!**\n\nWhat kind of accommodation are you looking for in Bangalore? Tell me your college, preferred rent, gender preference, or ask to compare specific PGs.',
        timestamp: 'Just now',
      },
    ])
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className={cn(
          'relative flex w-full flex-col overflow-hidden bg-background shadow-2xl transition-all duration-200 border border-border',
          isExpanded
            ? 'h-[100dvh] sm:h-[92vh] sm:max-w-4xl sm:rounded-2xl'
            : 'h-[92dvh] sm:h-[680px] sm:max-w-2xl sm:rounded-2xl',
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-card/80 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-amber-500 text-white shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-base font-bold tracking-tight text-foreground">
                  PG AI Assistant
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live MongoDB
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Bangalore Student Stays · Intelligent Recommendations & Comparison
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-muted-foreground">
            <button
              type="button"
              onClick={handleResetChat}
              title="Reset conversation"
              className="rounded-lg p-2 transition-colors hover:bg-muted hover:text-foreground"
            >
              <RefreshCw className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'Normal size' : 'Expand window'}
              className="hidden rounded-lg p-2 transition-colors hover:bg-muted hover:text-foreground sm:block"
            >
              {isExpanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close chat"
              className="rounded-lg p-2 transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'flex gap-3 leading-relaxed',
                msg.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              {msg.role === 'assistant' && (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary mt-0.5">
                  <Bot className="size-4.5" />
                </div>
              )}

              <div
                className={cn(
                  'max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-sm',
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-none'
                    : 'bg-card border border-border/70 text-foreground rounded-bl-none',
                )}
              >
                {/* Message Content with basic Markdown formatting */}
                <div className="space-y-2 prose prose-sm dark:prose-invert max-w-none text-current">
                  {msg.content.split('\n\n').map((block, idx) => {
                    // Check for headers
                    if (block.startsWith('### ')) {
                      return (
                        <h4 key={idx} className="font-serif text-base font-bold mt-2 mb-1 text-current">
                          {block.replace('### ', '')}
                        </h4>
                      )
                    }
                    if (block.startsWith('#### ')) {
                      return (
                        <h5 key={idx} className="font-semibold text-sm mt-1.5 mb-1 text-current">
                          {block.replace('#### ', '')}
                        </h5>
                      )
                    }

                    // Check for list block
                    if (block.includes('\n- ') || block.startsWith('- ')) {
                      const items = block.split('\n').filter((l) => l.trim().startsWith('-'))
                      return (
                        <ul key={idx} className="list-disc pl-4 space-y-1 my-1">
                          {items.map((item, i) => (
                            <li key={i} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(item.replace(/^-\s*/, '')) }} />
                          ))}
                        </ul>
                      )
                    }

                    return (
                      <p
                        key={idx}
                        className="my-1 whitespace-pre-wrap leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(block) }}
                      />
                    )
                  })}
                </div>

                {/* Structured Comparison Table if available */}
                {msg.comparison && <AiComparisonTable comparison={msg.comparison} />}

                {/* Embedded Property Recommendation Cards */}
                {msg.properties && msg.properties.length > 0 && (
                  <div className="mt-3 space-y-2.5 pt-2 border-t border-border/50">
                    <p className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                      Recommended Verified Properties ({msg.properties.length}):
                    </p>
                    <div className="grid gap-2 sm:grid-cols-1">
                      {msg.properties.map((prop) => (
                        <AiPropertyCard
                          key={prop.id}
                          property={prop}
                          onAskAbout={(name) => sendMessage(`Tell me more about ${name} and student reviews`)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground mt-0.5">
                  <User className="size-4" />
                </div>
              )}
            </div>
          ))}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex items-center gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Bot className="size-4.5" />
              </div>
              <div className="rounded-2xl rounded-bl-none border border-border/70 bg-card px-4 py-3 text-xs text-muted-foreground shadow-sm flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="size-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <span className="size-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                  <span className="size-2 rounded-full bg-primary animate-bounce" />
                </div>
                <span>Searching Bangalore stays & generating answer...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Queries Chips */}
        <div className="border-t border-border/60 bg-muted/30 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="shrink-0 text-[11px] font-semibold text-muted-foreground mr-1">
              Suggestions:
            </span>
            {SUGGESTED_QUERIES.map((query) => (
              <button
                key={query}
                type="button"
                onClick={() => sendMessage(query)}
                disabled={isLoading}
                className="shrink-0 rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary disabled:opacity-50"
              >
                {query}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage()
          }}
          className="border-t border-border bg-card p-3 sm:px-6 sm:py-3.5"
        >
          <div className="relative flex items-center">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about PGs near BMSCE, RVCE, food, rent, comparison..."
              disabled={isLoading}
              className="w-full rounded-xl border border-input bg-background py-2.5 pl-4 pr-12 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-1.5 rounded-lg bg-primary p-2 text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40"
              title="Send question"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground px-1">
            <span>Powered by Gemini & MongoDB Atlas Real Stays</span>
            <span>Press Enter to send</span>
          </div>
        </form>
      </div>
    </div>
  )
}

/**
 * Basic inline markdown parser (bold **text**, italic *text*, links)
 */
function formatInlineMarkdown(text: string): string {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-muted text-xs font-mono">$1</code>')
}
