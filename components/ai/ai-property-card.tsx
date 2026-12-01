'use client'

import { Check, ExternalLink, MapPin, Sparkles, Star, Utensils, Users } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { AiPropertyRecommendation } from '@/lib/ai/gemini-service'

interface AiPropertyCardProps {
  property: AiPropertyRecommendation
  onAskAbout?: (propertyName: string) => void
}

export function AiPropertyCard({ property, onAskAbout }: AiPropertyCardProps) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card p-3 shadow-sm transition-all hover:border-primary/40 hover:shadow-md sm:flex-row sm:gap-4 sm:p-3.5">
      {/* Thumbnail */}
      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-lg bg-muted sm:h-28 sm:w-36">
        <Image
          src={property.image || '/images/listings/listing-1.png'}
          alt={property.name}
          fill
          sizes="(max-width: 640px) 100vw, 150px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-2 top-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
          {property.genderLabel}
        </div>
        <div className="absolute bottom-2 left-2 rounded-md bg-primary/95 px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground backdrop-blur">
          {property.collegeShortName}
        </div>
      </div>

      {/* Details */}
      <div className="mt-2.5 flex flex-1 flex-col justify-between sm:mt-0">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-serif text-base font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                {property.name}
              </h4>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3 shrink-0 text-primary" />
                <span className="truncate">{property.area} · {property.distanceNote || `Near ${property.collegeShortName}`}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Star className="size-3 fill-amber-500 text-amber-500" />
              <span>{property.averageRating ? property.averageRating.toFixed(1) : '4.5'}</span>
            </div>
          </div>

          {/* Pricing & Sharing */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {property.rent ? `₹${property.rent.toLocaleString('en-IN')}/mo` : 'Price on request'}
            </span>
            <span className="text-muted-foreground/60">·</span>
            <span className="flex items-center gap-1 text-muted-foreground">
              <Users className="size-3 text-muted-foreground" />
              {property.sharing || 'Double Sharing'}
            </span>
            {property.foodIncluded !== false && (
              <>
                <span className="text-muted-foreground/60">·</span>
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <Utensils className="size-3" />
                  Food Included
                </span>
              </>
            )}
          </div>

          {/* Amenities Pills */}
          {property.amenities && property.amenities.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {property.amenities.slice(0, 3).map((am) => (
                <span
                  key={am}
                  className="rounded bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {am}
                </span>
              ))}
              {property.amenities.length > 3 && (
                <span className="text-[10px] text-muted-foreground self-center">
                  +{property.amenities.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-3 flex items-center gap-2 pt-1 border-t border-border/40">
          <Link
            href={`/listings/${property.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <span>View Details</span>
            <ExternalLink className="size-3" />
          </Link>

          {onAskAbout && (
            <button
              type="button"
              onClick={() => onAskAbout(property.name)}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Sparkles className="size-3 text-primary" />
              <span>Summarize</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
