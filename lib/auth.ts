import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { jwtVerify, SignJWT } from 'jose'
import { prisma } from './prisma'

const JWT_SECRET = process.env.JWT_SECRET || 'pghelp-production-fallback-secret-at-least-32-chars-long'
const secretKey = new TextEncoder().encode(JWT_SECRET)
export const AUTH_COOKIE_NAME = 'pghelp_session_token'

export interface UserSessionPayload {
  userId: string
  email: string
  role: 'student' | 'landlord' | 'admin'
  name: string
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function signSessionToken(payload: UserSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secretKey)
}

export async function verifySessionToken(token: string): Promise<UserSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey)
    return payload as unknown as UserSessionPayload
  } catch {
    return null
  }
}

export async function getSessionUser(req?: NextRequest): Promise<{
  id: string
  name: string
  email: string
  role: 'student' | 'landlord' | 'admin'
  phone: string | null
  collegeName: string | null
  avatarUrl: string | null
} | null> {
  try {
    let token: string | undefined

    // 1. Check request object first (cookie or Authorization header)
    if (req) {
      token = req.cookies.get(AUTH_COOKIE_NAME)?.value
      if (!token) {
        const authHeader = req.headers.get('authorization')
        if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
          token = authHeader.substring(7).trim()
        }
      }
    }

    // 2. Check next/headers cookies store
    if (!token) {
      try {
        const cookieStore = await cookies()
        token = cookieStore.get(AUTH_COOKIE_NAME)?.value
      } catch {
        // Can fail if called outside server request context
      }
    }

    if (!token) return null

    const payload = await verifySessionToken(token)
    if (!payload?.userId && !payload?.email) return null

    let user: any = null

    try {
      // Primary lookup: by MongoDB ObjectId from JWT payload
      if (payload.userId) {
        user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
            collegeName: true,
            avatarUrl: true,
          },
        })
      }

      // Secondary lookup: by verified email (handles database re-seed where MongoDB ObjectId changed)
      if (!user && payload.email) {
        user = await prisma.user.findUnique({
          where: { email: payload.email.toLowerCase().trim() },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
            collegeName: true,
            avatarUrl: true,
          },
        })
      }
    } catch (dbErr) {
      console.warn('getSessionUser database query warning:', dbErr)
    }

    if (user) {
      return user as {
        id: string
        name: string
        email: string
        role: 'student' | 'landlord' | 'admin'
        phone: string | null
        collegeName: string | null
        avatarUrl: string | null
      }
    }

    return null
  } catch {
    return null
  }
}
