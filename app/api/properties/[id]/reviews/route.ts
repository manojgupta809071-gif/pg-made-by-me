import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const reviews = await prisma.review.findMany({
      where: { propertyId: id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true,
            collegeName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const count = reviews.length
    const avgRating = count > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0
    const avgFood = count > 0 ? reviews.reduce((sum, r) => sum + (r.foodRating || r.rating), 0) / count : 0
    const avgClean = count > 0 ? reviews.reduce((sum, r) => sum + (r.cleanlinessRating || r.rating), 0) / count : 0
    const avgSafety = count > 0 ? reviews.reduce((sum, r) => sum + (r.safetyRating || r.rating), 0) / count : 0
    const avgWifi = count > 0 ? reviews.reduce((sum, r) => sum + (r.wifiRating || r.rating), 0) / count : 0

    return NextResponse.json({
      success: true,
      count,
      stats: {
        averageRating: Number(avgRating.toFixed(1)),
        foodRating: Number(avgFood.toFixed(1)),
        cleanlinessRating: Number(avgClean.toFixed(1)),
        safetyRating: Number(avgSafety.toFixed(1)),
        wifiRating: Number(avgWifi.toFixed(1)),
      },
      data: reviews,
    })
  } catch (error: any) {
    console.error('Error fetching reviews:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch reviews' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const user = await getSessionUser(request)
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in to submit a review.' },
        { status: 401 },
      )
    }

    if (user.role === 'landlord') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Landlord accounts cannot post student reviews.' },
        { status: 403 },
      )
    }

    const body = await request.json()

    const {
      rating,
      foodRating,
      cleanlinessRating,
      safetyRating,
      wifiRating,
      stayDuration,
      roomType,
      pros,
      cons,
      comment,
    } = body

    if (!rating || !comment || !comment.trim()) {
      return NextResponse.json(
        { success: false, error: 'Star rating (1-5) and review experience comment are required.' },
        { status: 400 },
      )
    }

    const numericRating = Number(rating)
    if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return NextResponse.json(
        { success: false, error: 'Rating must be a number between 1 and 5.' },
        { status: 400 },
      )
    }

    const property = await prisma.property.findUnique({
      where: { id },
    })

    if (!property) {
      return NextResponse.json({ success: false, error: 'Property not found' }, { status: 404 })
    }

    const newReview = await prisma.review.create({
      data: {
        propertyId: id,
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        rating: Math.min(5, Math.max(1, numericRating)),
        foodRating: foodRating ? Math.min(5, Math.max(1, Number(foodRating))) : null,
        cleanlinessRating: cleanlinessRating ? Math.min(5, Math.max(1, Number(cleanlinessRating))) : null,
        safetyRating: safetyRating ? Math.min(5, Math.max(1, Number(safetyRating))) : null,
        wifiRating: wifiRating ? Math.min(5, Math.max(1, Number(wifiRating))) : null,
        stayDuration: stayDuration || null,
        roomType: roomType || null,
        pros: pros || null,
        cons: cons || null,
        comment: comment.trim(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true,
            collegeName: true,
            avatarUrl: true,
          },
        },
      },
    })

    // Recalculate averageRating and reviewCount on Property
    const allReviews = await prisma.review.findMany({
      where: { propertyId: id },
      select: { rating: true },
    })

    const count = allReviews.length
    const totalScore = allReviews.reduce((sum, r) => sum + r.rating, 0)
    const avg = count > 0 ? totalScore / count : 4.5

    await prisma.property.update({
      where: { id },
      data: {
        averageRating: Number(avg.toFixed(1)),
        reviewCount: count,
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Student review submitted successfully',
        data: newReview,
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error('Error submitting review:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to submit review' },
      { status: 500 },
    )
  }
}
