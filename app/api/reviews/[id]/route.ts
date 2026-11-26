import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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

    const review = await prisma.review.findUnique({
      where: { id },
    })

    if (!review) {
      return NextResponse.json({ success: false, error: 'Review not found' }, { status: 404 })
    }

    if (review.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. You can only edit your own reviews.' },
        { status: 403 },
      )
    }

    const body = await request.json()
    const updateData: any = {}

    if (body.rating !== undefined) {
      const numRating = Number(body.rating)
      if (isNaN(numRating) || numRating < 1 || numRating > 5) {
        return NextResponse.json({ success: false, error: 'Rating must be between 1 and 5' }, { status: 400 })
      }
      updateData.rating = numRating
    }

    if (body.foodRating !== undefined) updateData.foodRating = Number(body.foodRating)
    if (body.cleanlinessRating !== undefined) updateData.cleanlinessRating = Number(body.cleanlinessRating)
    if (body.safetyRating !== undefined) updateData.safetyRating = Number(body.safetyRating)
    if (body.wifiRating !== undefined) updateData.wifiRating = Number(body.wifiRating)
    if (body.stayDuration !== undefined) updateData.stayDuration = body.stayDuration
    if (body.roomType !== undefined) updateData.roomType = body.roomType
    if (body.pros !== undefined) updateData.pros = body.pros
    if (body.cons !== undefined) updateData.cons = body.cons
    if (body.comment !== undefined) updateData.comment = body.comment.trim()

    const updated = await prisma.review.update({
      where: { id },
      data: updateData,
    })

    // Recalculate property average rating
    const allReviews = await prisma.review.findMany({
      where: { propertyId: review.propertyId },
      select: { rating: true },
    })
    const count = allReviews.length
    const avg = count > 0 ? allReviews.reduce((sum, r) => sum + r.rating, 0) / count : null

    await prisma.property.update({
      where: { id: review.propertyId },
      data: {
        averageRating: avg !== null ? Number(avg.toFixed(1)) : null,
        reviewCount: count,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Review updated successfully',
      data: updated,
    })
  } catch (error: any) {
    console.error('Error updating review:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to update review' }, { status: 500 })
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

    const review = await prisma.review.findUnique({
      where: { id },
    })

    if (!review) {
      return NextResponse.json({ success: false, error: 'Review not found' }, { status: 404 })
    }

    if (review.userId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. You can only delete your own reviews.' },
        { status: 403 },
      )
    }

    const propertyId = review.propertyId

    await prisma.review.delete({
      where: { id },
    })

    // Recalculate property average rating
    const allReviews = await prisma.review.findMany({
      where: { propertyId },
      select: { rating: true },
    })
    const count = allReviews.length
    const avg = count > 0 ? allReviews.reduce((sum, r) => sum + r.rating, 0) / count : null

    await prisma.property.update({
      where: { id: propertyId },
      data: {
        averageRating: avg !== null ? Number(avg.toFixed(1)) : null,
        reviewCount: count,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Review deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting review:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to delete review' }, { status: 500 })
  }
}
