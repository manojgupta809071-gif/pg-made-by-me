import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getListingById, mapPrismaToPgListing } from '@/lib/services/pg-service'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  try {
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        reviews: {
          orderBy: { createdAt: 'desc' },
        },
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
          },
        },
      },
    })

    if (property) {
      const listing = mapPrismaToPgListing(property)
      return NextResponse.json({
        success: true,
        data: {
          ...listing,
          reviews: property.reviews,
          owner: property.owner,
        },
      })
    }
  } catch (err) {
    console.warn(`Prisma /api/properties/${id} fallback:`, err)
  }

  const fallback = await getListingById(id)
  if (!fallback) {
    return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 })
  }

  return NextResponse.json({
    success: true,
    data: fallback,
  })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 },
      )
    }

    const existing = await prisma.property.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Property not found' }, { status: 404 })
    }

    // Ownership check: Admin or owner can modify
    const isOwner = !existing.ownerId || existing.ownerId === user.id
    const isAdmin = user.role === 'admin'
    const isAuthorizedLandlord = user.role === 'landlord' && isOwner

    if (!isAdmin && !isAuthorizedLandlord) {
      return NextResponse.json(
        { success: false, error: 'Forbidden. You do not have permission to modify this property.' },
        { status: 403 },
      )
    }

    const body = await request.json()
    const updateData: any = {}

    if (body.name !== undefined) updateData.name = body.name.trim()
    if (body.area !== undefined) updateData.area = body.area.trim()
    if (body.address !== undefined) updateData.address = body.address.trim()
    if (body.type !== undefined) updateData.type = body.type
    if (body.gender !== undefined) {
      updateData.gender = body.gender
      updateData.genderLabel = body.gender === 'girls' ? 'Women' : body.gender === 'boys' ? 'Men' : 'Co-living'
    }
    if (body.sharing !== undefined) updateData.sharing = body.sharing
    if (body.roomType !== undefined) updateData.roomType = body.roomType
    if (body.rent !== undefined) updateData.rent = body.rent !== null ? Math.max(0, Number(body.rent)) : null
    if (body.deposit !== undefined) updateData.deposit = body.deposit !== null ? Math.max(0, Number(body.deposit)) : null
    if (body.phone !== undefined) updateData.phone = body.phone
    if (body.foodIncluded !== undefined) updateData.foodIncluded = Boolean(body.foodIncluded)
    if (body.amenities !== undefined) {
      updateData.amenities = typeof body.amenities === 'string' ? body.amenities : JSON.stringify(body.amenities)
    }
    if (body.image !== undefined) updateData.image = body.image
    if (body.images !== undefined) {
      updateData.images = typeof body.images === 'string' ? body.images : JSON.stringify(body.images)
    }
    if (body.lat !== undefined) updateData.lat = Number(body.lat)
    if (body.lng !== undefined) updateData.lng = Number(body.lng)
    if (body.placeId !== undefined) updateData.placeId = body.placeId
    if (body.distanceKm !== undefined) updateData.distanceKm = Number(body.distanceKm)
    if (body.distanceNote !== undefined) updateData.distanceNote = body.distanceNote

    // Update Google Maps URL if placeId or name/address changed
    if (body.googleMapsUrl !== undefined) {
      updateData.googleMapsUrl = body.googleMapsUrl
    } else if (body.placeId) {
      updateData.googleMapsUrl = `https://www.google.com/maps/place/?q=place_id:${body.placeId}`
    } else if (body.name || body.address) {
      const targetName = body.name || existing.name
      const targetAddr = body.address || existing.address
      updateData.googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${targetName}, ${targetAddr}`)}`
    }

    // Associate unowned legacy property with this landlord
    if (!existing.ownerId && user.role === 'landlord') {
      updateData.ownerId = user.id
    }

    const updated = await prisma.property.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json({
      success: true,
      message: 'Property updated successfully',
      data: mapPrismaToPgListing(updated),
    })
  } catch (error: any) {
    console.error('Error updating property:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to update property' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 },
      )
    }

    const existing = await prisma.property.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Property not found' }, { status: 404 })
    }

    const isOwner = !existing.ownerId || existing.ownerId === user.id
    const isAdmin = user.role === 'admin'
    const isAuthorizedLandlord = user.role === 'landlord' && isOwner

    if (!isAdmin && !isAuthorizedLandlord) {
      return NextResponse.json(
        { success: false, error: 'Forbidden. You do not have permission to delete this property.' },
        { status: 403 },
      )
    }

    await prisma.property.delete({ where: { id } })

    return NextResponse.json({
      success: true,
      message: 'Property deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting property:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to delete property' }, { status: 500 })
  }
}
