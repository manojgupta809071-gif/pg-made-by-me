import { NextResponse } from 'next/server'
import { colleges as fallbackColleges } from '@/lib/colleges'
import { prisma } from '@/lib/prisma'
import { getListingsCountByCollege } from '@/lib/services/pg-service'

export async function GET() {
  try {
    const dbColleges = await prisma.college.findMany({
      orderBy: { name: 'asc' },
    })

    const counts = await getListingsCountByCollege()

    if (dbColleges && dbColleges.length > 0) {
      const data = dbColleges.map((c) => ({
        ...c,
        listingsCount: counts[c.slug] || 0,
      }))
      return NextResponse.json({
        success: true,
        count: data.length,
        data,
      })
    }
  } catch (err) {
    console.warn('API /api/colleges fallback:', err)
  }

  const counts = await getListingsCountByCollege()
  const data = fallbackColleges.map((c) => ({
    ...c,
    listingsCount: counts[c.slug] || 0,
  }))

  return NextResponse.json({
    success: true,
    count: data.length,
    data,
  })
}
