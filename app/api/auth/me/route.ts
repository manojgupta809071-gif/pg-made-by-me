import { type NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request)
  if (!user) {
    return NextResponse.json({
      success: false,
      user: null,
    })
  }

  return NextResponse.json({
    success: true,
    user,
  })
}
