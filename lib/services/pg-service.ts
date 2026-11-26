import { REAL_PG_LISTINGS, type Gender, type PgListing, type PropertyType, type Sharing } from '@/lib/data/pg-listings'
import { prisma } from '@/lib/prisma'

export interface ListingFilterOptions {
  collegeSlug?: string
  types?: PropertyType[]
  gender?: Gender | 'any'
  sharing?: Sharing[]
  food?: 'any' | 'included' | 'not-included'
  amenities?: string[]
  maxRent?: number
  query?: string
}

export type SortKey = 'relevance' | 'rating' | 'distance' | 'rent-asc' | 'rent-desc' | 'name-asc'

function parseJsonArray<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback
  try {
    return JSON.parse(str)
  } catch {
    return fallback
  }
}

export function mapPrismaToPgListing(p: any): PgListing {
  const images = parseJsonArray<string[]>(p.images, [p.image || '/images/listings/listing-1.png'])
  return {
    id: p.id,
    name: p.name,
    collegeSlug: p.collegeSlug,
    collegeName: p.collegeName,
    collegeShortName: p.collegeShortName,
    area: p.area,
    address: p.address,
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    type: p.type as PropertyType,
    roomType: p.roomType ?? null,
    sharing: (p.sharing as Sharing) ?? null,
    gender: p.gender as Gender,
    genderLabel: p.genderLabel,
    googleMapsRating: p.googleMapsRating ?? null,
    phone: p.phone ?? null,
    googleMapsUrl:
      p.googleMapsUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.address}`)}`,
    verificationNotes: p.verificationNotes || '',
    distanceNote: p.distanceNote ?? null,
    distanceKm: p.distanceKm ?? null,
    rent: p.rent ?? null,
    deposit: p.deposit ?? null,
    amenities: parseJsonArray<string[]>(p.amenities, []),
    foodIncluded: p.foodIncluded ?? null,
    image: p.image ?? (images[0] || '/images/listings/listing-1.png'),
    images,
    imageAlt: `${p.name} student accommodation near ${p.collegeShortName}`,
    isVerifiedListing: Boolean(p.isVerifiedListing),
    source: 'Verified Database Listing',
    averageRating: p.averageRating ?? p.googleMapsRating ?? 4.5,
    reviewCount: p.reviewCount ?? 0,
    ownerId: p.ownerId ?? null,
  }
}

/**
 * Service Layer abstraction for PG Listings.
 * Reads directly from PostgreSQL/SQLite Prisma database, with instant in-memory fallback.
 */
export async function getAllListings(): Promise<PgListing[]> {
  try {
    const properties = await prisma.property.findMany({
      where: { status: 'published' },
      orderBy: { createdAt: 'desc' },
    })
    if (properties && properties.length > 0) {
      return properties.map(mapPrismaToPgListing)
    }
  } catch (err) {
    console.warn('Prisma getAllListings fallback to mock data:', err)
  }
  return [...REAL_PG_LISTINGS]
}

export async function getListingById(id: string): Promise<PgListing | null> {
  try {
    const match = await prisma.property.findUnique({
      where: { id },
    })
    if (match) {
      return mapPrismaToPgListing(match)
    }
  } catch (err) {
    console.warn('Prisma getListingById fallback to mock data:', err)
  }
  const match = REAL_PG_LISTINGS.find((p) => p.id === id)
  return match ? { ...match } : null
}

export async function getListingsByCollege(
  collegeSlug: string,
  filters?: ListingFilterOptions,
  sort: SortKey = 'relevance',
): Promise<PgListing[]> {
  let listings: PgListing[] = []

  try {
    const dbListings = await prisma.property.findMany({
      where: {
        collegeSlug,
        status: 'published',
      },
    })
    if (dbListings && dbListings.length > 0) {
      listings = dbListings.map(mapPrismaToPgListing)
    }
  } catch (err) {
    console.warn('Prisma getListingsByCollege fallback to mock data:', err)
  }

  if (listings.length === 0) {
    listings = REAL_PG_LISTINGS.filter((p) => p.collegeSlug === collegeSlug)
  }

  if (filters) {
    listings = applyFilters(listings, filters)
  }

  return sortListings(listings, sort)
}

export async function searchListings(query: string, filters?: ListingFilterOptions): Promise<PgListing[]> {
  const q = query.trim().toLowerCase()
  let listings = await getAllListings()

  if (q) {
    listings = listings.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.collegeName.toLowerCase().includes(q) ||
        p.collegeShortName.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q),
    )
  }

  if (filters) {
    listings = applyFilters(listings, filters)
  }

  return listings
}

export async function getListingsCountByCollege(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  try {
    const groups = await prisma.property.groupBy({
      by: ['collegeSlug'],
      where: { status: 'published' },
      _count: { id: true },
    })
    for (const g of groups) {
      counts[g.collegeSlug] = g._count.id
    }
    if (Object.keys(counts).length > 0) return counts
  } catch (err) {
    console.warn('Prisma getListingsCountByCollege fallback:', err)
  }

  for (const item of REAL_PG_LISTINGS) {
    counts[item.collegeSlug] = (counts[item.collegeSlug] || 0) + 1
  }
  return counts
}

function applyFilters(listings: PgListing[], filters: ListingFilterOptions): PgListing[] {
  return listings.filter((item) => {
    if (filters.types && filters.types.length > 0) {
      if (!filters.types.includes(item.type)) return false
    }

    if (filters.gender && filters.gender !== 'any') {
      if (item.gender !== filters.gender && item.gender !== 'co-living') return false
    }

    if (filters.sharing && filters.sharing.length > 0) {
      if (item.sharing && !filters.sharing.includes(item.sharing)) return false
    }

    if (filters.food && filters.food !== 'any') {
      const wantFood = filters.food === 'included'
      if (item.foodIncluded !== null && item.foodIncluded !== wantFood) return false
    }

    if (filters.amenities && filters.amenities.length > 0) {
      const hasAll = filters.amenities.every((a) => item.amenities.includes(a))
      if (!hasAll && item.amenities.length > 0) return false
    }

    if (typeof filters.maxRent === 'number' && filters.maxRent > 0) {
      if (item.rent !== null && item.rent > filters.maxRent) return false
    }

    if (filters.query) {
      const q = filters.query.trim().toLowerCase()
      const matches =
        item.name.toLowerCase().includes(q) ||
        item.area.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q)
      if (!matches) return false
    }

    return true
  })
}

function sortListings(listings: PgListing[], sort: SortKey): PgListing[] {
  const sorted = [...listings]

  switch (sort) {
    case 'rating':
      return sorted.sort((a, b) => (b.averageRating ?? b.googleMapsRating ?? 0) - (a.averageRating ?? a.googleMapsRating ?? 0))

    case 'distance':
      return sorted.sort((a, b) => {
        const distA = a.distanceKm ?? 999
        const distB = b.distanceKm ?? 999
        return distA - distB
      })

    case 'rent-asc':
      return sorted.sort((a, b) => {
        const rentA = a.rent ?? 999999
        const rentB = b.rent ?? 999999
        return rentA - rentB
      })

    case 'rent-desc':
      return sorted.sort((a, b) => (b.rent ?? 0) - (a.rent ?? 0))

    case 'name-asc':
      return sorted.sort((a, b) => a.name.localeCompare(b.name))

    case 'relevance':
    default:
      return sorted.sort((a, b) => {
        const ratingA = a.averageRating ?? a.googleMapsRating ?? 0
        const ratingB = b.averageRating ?? b.googleMapsRating ?? 0
        return ratingB - ratingA
      })
  }
}
