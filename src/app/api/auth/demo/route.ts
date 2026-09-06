import { NextRequest, NextResponse } from 'next/server'
import { setupAdminDemoAccount, setupDemoAccount } from '@/utils/db/actions'

const SESSION_COOKIE = 'civora-session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days in seconds

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({ role: 'citizen' }))
    const role = body.role === 'admin' ? 'admin' : 'citizen'
    let user: any = null

    if (role === 'admin') {
      user = await setupAdminDemoAccount()
    } else {
      user = await setupDemoAccount()
    }

    if (!user) {
      return NextResponse.json({ error: 'Failed to create demo account' }, { status: 500 })
    }

    const userRole = user.role || role

    const sessionPayload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: userRole,
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE,
    }

    const sessionValue = Buffer.from(JSON.stringify(sessionPayload)).toString('base64')

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: userRole,
      }
    })

    // Set HTTP-only session cookie so server middleware & API routes recognize role immediately
    response.cookies.set(SESSION_COOKIE, sessionValue, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE,
      path: '/',
    })

    return response
  } catch (error) {
    console.error('[/api/auth/demo] Error:', error)
    return NextResponse.json({ error: 'Server error setting up demo' }, { status: 500 })
  }
}
