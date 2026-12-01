'use client'

import { ArrowRight, Bot, Compass, Sparkles } from 'lucide-react'

export function AIAssistantBanner() {
  function openWithQuery(query?: string) {
    window.dispatchEvent(new CustomEvent('open_ai_assistant', { detail: { query } }))
  }

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-white/30 bg-black/40 p-4 text-white backdrop-blur-md md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-md">
            <Sparkles className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-wide text-amber-300 uppercase">
                AI PG Assistant
              </span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white">
                Powered by Gemini & MongoDB
              </span>
            </div>
            <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
              Not sure where to stay? Ask our AI in natural language to find, compare or summarize Bangalore PGs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openWithQuery()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-black shadow-lg transition-all hover:bg-white/90 hover:scale-[1.02] shrink-0"
        >
          <Bot className="size-4 text-primary" />
          <span>Ask AI Assistant</span>
          <ArrowRight className="size-3.5" />
        </button>
      </div>

      {/* Suggested Quick Prompts */}
      <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-xs">
        <span className="text-[11px] font-medium text-white/60">Try asking:</span>
        <button
          type="button"
          onClick={() => openWithQuery('Find a boys PG near BMSCE under ₹10,000')}
          className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] text-white/90 transition-colors hover:bg-white/20 hover:text-white"
        >
          &quot;Boys PG near BMSCE under ₹10,000&quot;
        </button>
        <button
          type="button"
          onClick={() => openWithQuery('Show girls PGs with Wi-Fi and food facilities')}
          className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] text-white/90 transition-colors hover:bg-white/20 hover:text-white"
        >
          &quot;Girls PGs with Wi-Fi & food&quot;
        </button>
        <button
          type="button"
          onClick={() => openWithQuery('Compare Paradise Boys PG and Basavanagudi Coliving')}
          className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] text-white/90 transition-colors hover:bg-white/20 hover:text-white"
        >
          &quot;Compare PGs&quot;
        </button>
      </div>
    </div>
  )
}
