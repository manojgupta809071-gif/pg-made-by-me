import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { mapPrismaToPgListing } from '@/lib/services/pg-service'

type Context = {
  params: Promise<{ id: string }>
}

// GET: Fetch one property
export async function GET(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params

    const property = await prisma.property.findUnique({
      where: { id },
    })

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: mapPrismaToPgListing(property),
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}

// PUT: Update property
export async function PUT(
  request: NextRequest,
  { params }: Context
) {
  try {
    const user = await getSessionUser(request)

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params

    const existing = await prisma.property.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      )
    }

    if (user.role !== 'admin' && existing.ownerId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'You cannot update this property' },
        { status: 403 }
      )
    }

    const body = await request.json()

    const allowedFields = [
      'name', 'area', 'address', 'rent', 'deposit',
      'phone', 'sharing', 'roomType', 'foodIncluded', 'status',
    ]

    const updateData: Record<string, any> = {}

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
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
    return NextResponse.json(
      { success: false, error: error.message || 'Update failed' },
      { status: 500 }
    )
  }
}

// DELETE: Delete property
export async function DELETE(
  request: NextRequest,
  { params }: Context
) {
  try {
    const user = await getSessionUser(request)

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { id } = await params

    const existing = await prisma.property.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      )
    }

    if (user.role !== 'admin' && existing.ownerId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'You cannot delete this property' },
        { status: 403 }
      )
    }

    await prisma.property.delete({
      where: { id },
    })

    return NextResponse.json({
      success: true,
      message: 'Property deleted successfully',
    })
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Delete failed' },
      { status: 500 }
    )
  }
}