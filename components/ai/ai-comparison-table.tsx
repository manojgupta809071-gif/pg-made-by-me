'use client'

import { ExternalLink, Star } from 'lucide-react'
import Link from 'next/link'
import type { AiComparisonItem } from '@/lib/ai/gemini-service'

interface AiComparisonTableProps {
  comparison: {
    properties: AiComparisonItem[]
    summaryText?: string
  }
}

export function AiComparisonTable({ comparison }: AiComparisonTableProps) {
  const { properties } = comparison

  if (!properties || properties.length === 0) return null

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border/80 bg-card/60 shadow-sm">
      <div className="border-b border-border/60 bg-muted/40 px-3.5 py-2">
        <h5 className="text-xs font-semibold text-foreground">⚖️ Structured PG Comparison</h5>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-xs">
          <thead>
            <tr className="border-b border-border/60 bg-muted/20">
              <th className="p-2.5 font-semibold text-muted-foreground">Feature</th>
              {properties.map((p) => (
                <th key={p.id} className="p-2.5 font-semibold text-foreground">
                  <div className="flex flex-col">
                    <span className="truncate max-w-[140px] font-serif font-bold">{p.name}</span>
                    <span className="text-[10px] text-primary">{p.collegeShortName}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Monthly Rent</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">
                  {p.rent}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Deposit</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 text-foreground">
                  {p.deposit}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Room Sharing</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 text-foreground">
                  {p.sharing}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Accommodation</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 text-foreground">
                  {p.gender}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Food Policy</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 text-foreground">
                  {p.foodPolicy}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Campus Commute</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 text-foreground">
                  {p.distanceToCampus}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Student Rating</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5 font-semibold text-amber-600 dark:text-amber-400">
                  {p.rating}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-2.5 font-medium text-muted-foreground">Action</td>
              {properties.map((p) => (
                <td key={p.id} className="p-2.5">
                  <Link
                    href={`/listings/${p.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                  >
                    <span>View</span>
                    <ExternalLink className="size-2.5" />
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
