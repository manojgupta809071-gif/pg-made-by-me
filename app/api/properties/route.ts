import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import type { Gender, PropertyType, Sharing } from '@/lib/data/pg-listings'
import { prisma } from '@/lib/prisma'
import {
  getAllListings,
  getListingsByCollege,
  mapPrismaToPgListing,
  type SortKey,
} from '@/lib/services/pg-service'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const college = searchParams.get('college')
  const type = searchParams.get('type')
  const gender = searchParams.get('gender')
  const sort = (searchParams.get('sort') as SortKey) || 'relevance'
  const query = searchParams.get('q')
  const maxRent = searchParams.get('maxRent') ? Number(searchParams.get('maxRent')) : undefined
  const ownerId = searchParams.get('ownerId')

  if (ownerId) {
    try {
      const owned = await prisma.property.findMany({
        where: { ownerId },
        orderBy: { updatedAt: 'desc' },
      })
      return NextResponse.json({
        success: true,
        total: owned.length,
        data: owned.map(mapPrismaToPgListing),
      })
    } catch {
      return NextResponse.json({ success: false, error: 'Failed to fetch owner properties' }, { status: 500 })
    }
  }

  const filterOptions = {
    collegeSlug: college || undefined,
    types: type ? (type.split(',') as PropertyType[]) : undefined,
    gender: gender ? (gender as Gender | 'any') : undefined,
    query: query || undefined,
    maxRent,
  }

  let listings = college
    ? await getListingsByCollege(college, filterOptions, sort)
    : await getAllListings()

  if (!college && (query || type || gender || maxRent)) {
    if (type) {
      const types = type.split(',')
      listings = listings.filter((l) => types.includes(l.type))
    }
    if (gender && gender !== 'any') {
      listings = listings.filter((l) => l.gender === gender || l.gender === 'co-living')
    }
    if (maxRent) {
      listings = listings.filter((l) => (l.rent ? l.rent <= maxRent : true))
    }
    if (query) {
      const q = query.toLowerCase()
      listings = listings.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.area.toLowerCase().includes(q) ||
          l.address.toLowerCase().includes(q) ||
          l.collegeName.toLowerCase().includes(q),
      )
    }
  }

  return NextResponse.json({
    success: true,
    total: listings.length,
    data: listings,
  })
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in to list a property.' },
        { status: 401 },
      )
    }

    if (user.role !== 'landlord' && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Only landlord or administrator accounts can list properties.' },
        { status: 403 },
      )
    }

    const body = await request.json()

    const {
      name,
      collegeSlug,
      type = 'pg',
      gender = 'boys',
      sharing = 'double',
      roomType,
      rent,
      deposit,
      address,
      area,
      phone,
      amenities = [],
      foodIncluded = true,
      lat,
      lng,
      placeId,
      image,
      images = [],
    } = body

    if (!name || !address || !area || !collegeSlug) {
      return NextResponse.json(
        { success: false, error: 'Name, address, area, and college are required fields.' },
        { status: 400 },
      )
    }

    // Match college to get shortName and coordinates
    const college = await prisma.college.findUnique({
      where: { slug: collegeSlug },
    })

    const collegeName = college?.name || 'Bangalore University Campus'
    const collegeShortName = college?.shortName || 'Campus'
    const genderLabel = gender === 'girls' ? 'Women' : gender === 'boys' ? 'Men' : 'Co-living'

    // Generate unique slug id
    const baseSlug = `${collegeSlug.split('-')[0]}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`
    const id = `${baseSlug}-${Date.now().toString().slice(-4)}`

    const defaultImg = image || (images.length > 0 ? images[0] : '/images/listings/listing-1.png')

    const propertyLat = lat ? Number(lat) : college?.lat ? college.lat + 0.002 : 12.9716
    const propertyLng = lng ? Number(lng) : college?.lng ? college.lng + 0.002 : 77.5946

    const newProperty = await prisma.property.create({
      data: {
        id,
        name: name.trim(),
        collegeId: college?.id,
        collegeSlug,
        collegeName,
        collegeShortName,
        area: area.trim(),
        address: address.trim(),
        lat: propertyLat,
        lng: propertyLng,
        placeId: placeId || null,
        type,
        gender,
        genderLabel,
        sharing,
        roomType: roomType || `${sharing ? sharing.charAt(0).toUpperCase() + sharing.slice(1) : 'Standard'} Sharing`,
        rent: rent !== undefined && rent !== null ? Math.max(0, Number(rent)) : null,
        deposit: deposit !== undefined && deposit !== null ? Math.max(0, Number(deposit)) : null,
        amenities: typeof amenities === 'string' ? amenities : JSON.stringify(amenities),
        foodIncluded: Boolean(foodIncluded),
        phone: phone || user.phone || '+91 98450 12345',
        image: defaultImg,
        images: JSON.stringify(images.length > 0 ? images : [defaultImg, '/images/listings/listing-2.png']),
        isVerifiedListing: true,
        googleMapsRating: 4.8,
        googleMapsUrl: placeId
          ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`,
        verificationNotes: 'Newly registered and verified Bangalore property.',
        distanceKm: 0.5,
        distanceNote: `Approx 500m to ${collegeShortName}`,
        ownerId: user.id,
        status: 'published',
        averageRating: 4.8,
        reviewCount: 0,
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Property created successfully',
        data: mapPrismaToPgListing(newProperty),
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error('Error creating property:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create property' },
      { status: 500 },
    )
  }
}
