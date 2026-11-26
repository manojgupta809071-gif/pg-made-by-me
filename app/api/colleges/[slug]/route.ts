import { type NextRequest, NextResponse } from 'next/server'
import { colleges as fallbackColleges } from '@/lib/colleges'
import { prisma } from '@/lib/prisma'
import { getListingsByCollege } from '@/lib/services/pg-service'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params

  try {
    const college = await prisma.college.findUnique({
      where: { slug },
      include: {
        _count: { select: { properties: true } },
      },
    })

    if (college) {
      const properties = await getListingsByCollege(slug)
      return NextResponse.json({
        success: true,
        data: {
          ...college,
          listingsCount: college._count.properties,
          properties,
        },
      })
    }
  } catch (err) {
    console.warn(`API /api/colleges/${slug} fallback:`, err)
  }

  const fallback = fallbackColleges.find((c) => c.slug === slug)
  if (!fallback) {
    return NextResponse.json({ success: false, error: 'College not found' }, { status: 404 })
  }

  const properties = await getListingsByCollege(slug)
  return NextResponse.json({
    success: true,
    data: {
      ...fallback,
      listingsCount: properties.length,
      properties,
    },
  })
}
