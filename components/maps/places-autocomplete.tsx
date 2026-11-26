'use client'

import { Check, Compass, MapPin, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export interface PlaceSelection {
  address: string
  area: string
  lat: number
  lng: number
  placeId?: string
}

interface PlacesAutocompleteProps {
  value?: string
  onChange: (place: PlaceSelection) => void
  placeholder?: string
  className?: string
}

const BANGALORE_PRESET_LOCATIONS: PlaceSelection[] = [
  {
    area: 'Basavanagudi',
    address: 'Bull Temple Road, Basavanagudi, Bengaluru 560019',
    lat: 12.9410,
    lng: 77.5655,
    placeId: 'ChIJi8e8_60UrjsR2JtF3RzY6n0',
  },
  {
    area: 'Mathikere',
    address: 'MSR Nagar, Gokula Extension, Mathikere, Bengaluru 560054',
    lat: 13.0307,
    lng: 77.5649,
    placeId: 'ChIJV_7V5b8XrjsRW5fD7KzZ6z8',
  },
  {
    area: 'Banashankari',
    address: '100ft Outer Ring Road, Banashankari 3rd Stage, Bengaluru 560085',
    lat: 12.9344,
    lng: 77.5345,
    placeId: 'ChIJ8U3cW-YUrjsRzT1n0x_1rLw',
  },
  {
    area: 'Mailasandra / Mysuru Road',
    address: 'BEML Layout 7th Stage, Mailasandra, Bengaluru 560059',
    lat: 12.9237,
    lng: 77.4987,
    placeId: 'ChIJG661P7kRrjsR_Q7y5H6uYVw',
  },
  {
    area: 'S.G. Palya / Koramangala',
    address: 'Hosur Main Road, Bhavani Nagar, S.G. Palya, Bengaluru 560029',
    lat: 12.9343,
    lng: 77.6062,
    placeId: 'ChIJQY7g0P8TrjsRFm45xL3m3fE',
  },
  {
    area: 'Jayanagar',
    address: '26th Main Road, 9th Block Circle, Jayanagar, Bengaluru 560041',
    lat: 12.9279,
    lng: 77.5830,
    placeId: 'ChIJN1tT_w0UrjsRj5V87pZ6L9k',
  },
  {
    area: 'Kumaraswamy Layout',
    address: '50 Feet Main Road, 1st Stage, Kumaraswamy Layout, Bengaluru 560078',
    lat: 12.9090,
    lng: 77.5663,
    placeId: 'ChIJQ-H5qgYUrjsRO-zF4uN5e1A',
  },
  {
    area: 'V.V. Puram',
    address: 'K.R. Road, Journalist Colony, V.V. Puram, Bengaluru 560004',
    lat: 12.9568,
    lng: 77.5750,
    placeId: 'ChIJX92-uS8UrjsRo3g_d3Yn4_M',
  },
]

export function PlacesAutocomplete({
  value = '',
  onChange,
  placeholder = 'Search Bangalore address, locality, or college...',
  className = '',
}: PlacesAutocompleteProps) {
  const [inputValue, setInputValue] = useState(value)
  const [isOpen, setIsOpen] = useState(false)
  const [suggestions, setSuggestions] = useState<PlaceSelection[]>(BANGALORE_PRESET_LOCATIONS)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setInputValue(value)
  }, [value])

  // Filter presets or query Google Places Autocomplete if available
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value
    setInputValue(text)
    setIsOpen(true)

    if (!text.trim()) {
      setSuggestions(BANGALORE_PRESET_LOCATIONS)
      return
    }

    const q = text.toLowerCase()
    const filtered = BANGALORE_PRESET_LOCATIONS.filter(
      (p) => p.address.toLowerCase().includes(q) || p.area.toLowerCase().includes(q),
    )

    // Check if live google.maps.places is loaded in window
    const google = typeof window !== 'undefined' ? (window as any).google : null
    if (google?.maps?.places?.AutocompleteService) {
      try {
        const service = new google.maps.places.AutocompleteService()
        service.getPlacePredictions(
          {
            input: `${text}, Bangalore`,
            componentRestrictions: { country: 'in' },
          },
          (predictions: any[]) => {
            if (predictions && predictions.length > 0) {
              const liveSuggestions: PlaceSelection[] = predictions.map((pred) => ({
                area: pred.structured_formatting?.main_text || text,
                address: pred.description,
                lat: 12.9716, // Geocoded or default Bangalore center
                lng: 77.5946,
                placeId: pred.place_id,
              }))
              setSuggestions(liveSuggestions)
              return
            }
          },
        )
      } catch {
        // Fallback to presets
      }
    }

    if (filtered.length === 0) {
      setSuggestions([
        {
          area: text.split(',')[0]?.trim() || 'Bangalore',
          address: `${text}, Bengaluru, Karnataka`,
          lat: 12.9716,
          lng: 77.5946,
        },
      ])
    } else {
      setSuggestions(filtered)
    }
  }

  const handleSelect = (place: PlaceSelection) => {
    setInputValue(place.address)
    setIsOpen(false)
    onChange(place)
  }

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <MapPin className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-8 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <Compass className="pointer-events-none absolute right-3 size-4 text-primary" />
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg backdrop-blur-md">
          <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Bangalore Student Localities
          </div>
          {suggestions.map((s, idx) => (
            <button
              key={`${s.area}-${idx}`}
              type="button"
              onClick={() => handleSelect(s)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-foreground">{s.area}</p>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{s.address}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
