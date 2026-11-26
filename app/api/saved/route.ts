import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { mapPrismaToPgListing } from '@/lib/services/pg-service'

export async function GET(request: NextRequest) {
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        count: 0,
        ids: [],
        data: [],
      })
    }

    const saved = await prisma.savedProperty.findMany({
      where: { userId: user.id },
      include: {
        property: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const listings = saved.map((s) => mapPrismaToPgListing(s.property))
    const ids = saved.map((s) => s.propertyId)

    return NextResponse.json({
      success: true,
      authenticated: true,
      count: listings.length,
      ids,
      data: listings,
    })
  } catch (error: any) {
    console.error('Error fetching saved:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch saved listings' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSessionUser(request)
    const { propertyId } = await request.json()

    if (!propertyId) {
      return NextResponse.json({ success: false, error: 'Property ID required' }, { status: 400 })
    }

    // If user is not signed in, respond gracefully so frontend bookmarks persist in localStorage
    if (!user) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        message: 'Saved to local browser storage. Sign in to synchronize across devices.',
        propertyId,
      })
    }

    const existing = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: {
          userId: user.id,
          propertyId,
        },
      },
    })

    if (existing) {
      return NextResponse.json({
        success: true,
        authenticated: true,
        message: 'Already saved to account',
        data: existing,
      })
    }

    const created = await prisma.savedProperty.create({
      data: {
        userId: user.id,
        propertyId,
      },
    })

    return NextResponse.json(
      {
        success: true,
        authenticated: true,
        message: 'Saved to your account successfully',
        data: created,
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error('Error saving property:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to save property' }, { status: 500 })
  }
}
