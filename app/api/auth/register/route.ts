import { type NextRequest, NextResponse } from 'next/server'
import { AUTH_COOKIE_NAME, hashPassword, signSessionToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, role = 'student', phone, collegeName } = await request.json()

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required' },
        { status: 400 },
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters' },
        { status: 400 },
      )
    }

    const cleanEmail = email.toLowerCase().trim()
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    })

    if (existing) {
      return NextResponse.json(
        { success: false, error: 'An account with this email already exists' },
        { status: 409 },
      )
    }

    const passwordHash = await hashPassword(password)
    const validRole = role === 'landlord' ? 'landlord' : 'student'

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        role: validRole,
        phone: phone || null,
        collegeName: collegeName || null,
        avatarUrl: '/placeholder-user.jpg',
      },
    })

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role as 'student' | 'landlord',
      name: user.name,
    })

    const response = NextResponse.json({
      success: true,
      message: 'Account registered successfully',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        collegeName: user.collegeName,
        avatarUrl: user.avatarUrl,
      },
    }, { status: 201 })

    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })

    return response
  } catch (error: any) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Registration failed' },
      { status: 500 },
    )
  }
}
