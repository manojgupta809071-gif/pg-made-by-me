import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> },
) {
  const { propertyId } = await params
  try {
    const user = await getSessionUser()
    if (!user) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        message: 'Removed from local browser storage',
        propertyId,
      })
    }

    await prisma.savedProperty.deleteMany({
      where: {
        userId: user.id,
        propertyId,
      },
    })

    return NextResponse.json({
      success: true,
      authenticated: true,
      message: 'Property removed from your saved stays',
    })
  } catch (error: any) {
    console.error('Error removing saved:', error)
    return NextResponse.json({ success: false, error: error.message || 'Failed to remove saved' }, { status: 500 })
  }
}
