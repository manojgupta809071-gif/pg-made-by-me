'use client'

import { ExternalLink, Layers, LocateFixed, MapPin, Navigation, School, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export interface MapMarker {
  id: string
  title: string
  lat: number
  lng: number
  type: 'college' | 'pg' | 'hostel' | 'flat'
  rent?: number | null
  address?: string
  distanceNote?: string | null
  url?: string
}

interface InteractiveMapProps {
  center: { lat: number; lng: number }
  zoom?: number
  markers: MapMarker[]
  selectedMarkerId?: string
  onSelectMarker?: (marker: MapMarker) => void
  collegeLocation?: { lat: number; lng: number; name: string }
  className?: string
  height?: string
}

export function InteractiveMap({
  center,
  zoom = 15,
  markers = [],
  selectedMarkerId,
  onSelectMarker,
  collegeLocation,
  className = '',
  height = '420px',
}: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const [activeMarker, setActiveMarker] = useState<MapMarker | null>(null)
  const [currentZoom, setCurrentZoom] = useState(zoom)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [apiKeyAvailable, setApiKeyAvailable] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY

  useEffect(() => {
    if (selectedMarkerId) {
      const found = markers.find((m) => m.id === selectedMarkerId)
      if (found) setActiveMarker(found)
    }
  }, [selectedMarkerId, markers])

  // Check if live Google Maps can be loaded
  useEffect(() => {
    if (!apiKey || typeof window === 'undefined') {
      setApiKeyAvailable(false)
      return
    }

    let isMounted = true
    import('@googlemaps/js-api-loader')
      .then(async ({ importLibrary, setOptions }) => {
        setOptions({
          key: apiKey,
          v: 'weekly',
        })

        const { Map } = await importLibrary('maps')
        if (!isMounted || !mapContainerRef.current) return
        setApiKeyAvailable(true)

        const map = new Map(mapContainerRef.current, {
          center,
          zoom: currentZoom,
        })

        const google = (window as any).google

        // Add College Pin if present
        if (collegeLocation) {
          new google.maps.Marker({
            position: { lat: collegeLocation.lat, lng: collegeLocation.lng },
            map,
            title: `${collegeLocation.name} (Campus)`,
            icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
          })
        }

        // Add Property Markers
        markers.forEach((m) => {
          const isCollege = m.type === 'college'
          const marker = new google.maps.Marker({
            position: { lat: m.lat, lng: m.lng },
            map,
            title: m.title,
            icon: isCollege
              ? 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
              : 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
          })

          marker.addListener('click', () => {
            setActiveMarker(m)
            onSelectMarker?.(m)
          })
        })
      })
      .catch(() => {
        setApiKeyAvailable(false)
      })

    return () => {
      isMounted = false
    }
  }, [apiKey, center, markers])

  // Custom interactive map simulation when API key is not present
  // Uses authentic geographic projection centered on Bangalore coordinates
  const scale = Math.pow(2, currentZoom - 12) * 8000
  const getMarkerCoords = (lat: number, lng: number) => {
    // Relative coordinate conversion to container px
    const x = 50 + (lng - center.lng) * scale + panOffset.x
    const y = 50 - (lat - center.lat) * scale + panOffset.y
    return { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    })
  }

  const handleMouseUp = () => setIsDragging(false)

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border bg-slate-900/90 text-white shadow-xl ${className}`}
      style={{ height }}
    >
      {/* If Google Maps API loaded successfully, container renders here */}
      <div ref={mapContainerRef} className={`h-full w-full ${apiKeyAvailable ? 'block' : 'hidden'}`} />

      {/* Interactive Fallback Map (Rich vector Bangalore grid & real coordinates) */}
      {!apiKeyAvailable && (
        <div
          className="relative h-full w-full cursor-grab active:cursor-grabbing select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Subtle grid pattern resembling street maps */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `linear-gradient(#38bdf8 1px, transparent 1px), linear-gradient(90deg, #38bdf8 1px, transparent 1px)`,
              backgroundSize: `${30 * (currentZoom / 14)}px ${30 * (currentZoom / 14)}px`,
            }}
          />

          {/* Area watermark and Bangalore indicator */}
          <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md">
            <Layers className="size-3.5 text-primary" />
            <span>Bangalore, Karnataka • {center.lat.toFixed(4)}° N, {center.lng.toFixed(4)}° E</span>
          </div>

          {/* College Campus Marker (if provided) */}
          {collegeLocation && (
            <div
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transform transition-transform duration-300"
              style={{
                left: `${getMarkerCoords(collegeLocation.lat, collegeLocation.lng).x}%`,
                top: `${getMarkerCoords(collegeLocation.lat, collegeLocation.lng).y}%`,
              }}
            >
              <div className="group relative flex flex-col items-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg ring-4 ring-blue-400/40 animate-pulse">
                  <School className="size-5" />
                </div>
                <div className="mt-1 whitespace-nowrap rounded-md bg-blue-900/90 px-2 py-0.5 text-xs font-semibold text-white shadow-md backdrop-blur">
                  {collegeLocation.name} (Campus)
                </div>
              </div>
            </div>
          )}

          {/* Listing Markers */}
          {markers.map((m) => {
            const isSelected = activeMarker?.id === m.id
            const isCollege = m.type === 'college'
            const coords = getMarkerCoords(m.lat, m.lng)

            return (
              <div
                key={m.id}
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveMarker(m)
                  onSelectMarker?.(m)
                }}
                className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 transform cursor-pointer transition-all duration-200 ${
                  isSelected ? 'scale-125 z-40' : 'hover:scale-110'
                }`}
                style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className={`flex items-center justify-center rounded-full p-2 text-white shadow-md transition-colors ${
                      isCollege
                        ? 'bg-blue-600 ring-2 ring-blue-300'
                        : isSelected
                        ? 'bg-amber-500 ring-4 ring-amber-300'
                        : 'bg-emerald-600 hover:bg-emerald-500 ring-2 ring-emerald-300/60'
                    }`}
                  >
                    <MapPin className="size-4" />
                  </div>
                  {m.rent ? (
                    <span className="mt-0.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400 shadow backdrop-blur">
                      ₹{m.rent.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="mt-0.5 max-w-[100px] truncate rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 shadow backdrop-blur">
                      {m.title}
                    </span>
                  )}
                </div>
              </div>
            )
          })}

          {/* Selected Marker Info Popover */}
          {activeMarker && (
            <div className="absolute top-4 right-4 z-40 max-w-xs w-full rounded-xl border border-border/80 bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded bg-primary/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                  {activeMarker.type}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveMarker(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <h4 className="mt-1 font-serif text-sm font-semibold text-slate-100">{activeMarker.title}</h4>
              {activeMarker.address && (
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">{activeMarker.address}</p>
              )}
              {activeMarker.distanceNote && (
                <p className="mt-2 flex items-center gap-1 text-xs text-amber-400">
                  <Navigation className="size-3" />
                  {activeMarker.distanceNote}
                </p>
              )}
              {activeMarker.rent && (
                <div className="mt-2 text-sm font-bold text-emerald-400">
                  ₹{activeMarker.rent.toLocaleString('en-IN')} / month
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${activeMarker.title}, ${activeMarker.address || 'Bangalore'}`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Directions
                  <ExternalLink className="size-3" />
                </a>
                {activeMarker.url && (
                  <a
                    href={activeMarker.url}
                    className="flex items-center justify-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                  >
                    View Details
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Map Control Actions */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5 rounded-xl border border-white/10 bg-slate-900/80 p-1 backdrop-blur-md">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => setCurrentZoom((z) => Math.min(18, z + 1))}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomIn className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setCurrentZoom((z) => Math.max(12, z - 1))}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Reset position"
          onClick={() => {
            setPanOffset({ x: 0, y: 0 })
            setCurrentZoom(zoom)
          }}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <LocateFixed className="size-4" />
        </button>
      </div>
    </div>
  )
}
