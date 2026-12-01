'use client'

import { Bot, Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AiAssistantModal } from './ai-assistant-modal'

export function AIFloatingTrigger() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState<string | undefined>(undefined)

  useEffect(() => {
    function handleOpenEvent(event: any) {
      if (event.detail?.query) {
        setQuery(event.detail.query)
      } else {
        setQuery(undefined)
      }
      setIsOpen(true)
    }

    window.addEventListener('open_ai_assistant', handleOpenEvent)
    return () => window.removeEventListener('open_ai_assistant', handleOpenEvent)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setQuery(undefined)
          setIsOpen(true)
        }}
        aria-label="Open AI PG Assistant"
        className="group fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-primary via-amber-600 to-primary bg-[length:200%_auto] px-4 py-3 text-white shadow-xl shadow-primary/25 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-primary/40 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        <span className="relative flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-300 opacity-75" />
          <span className="relative inline-flex size-3 rounded-full bg-amber-400" />
        </span>
        <Sparkles className="size-5 transition-transform duration-300 group-hover:rotate-12" />
        <span className="font-semibold text-sm tracking-tight hidden sm:inline">
          Ask PG AI Assistant
        </span>
        <span className="font-semibold text-xs tracking-tight sm:hidden">
          AI Assistant
        </span>
      </button>

      <AiAssistantModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        initialQuery={query}
      />
    </>
  )
}
