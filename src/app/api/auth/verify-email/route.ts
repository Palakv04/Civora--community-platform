/**
 * GET /api/auth/verify-email?token=<raw_token>
 * Verifies the email verification token.
 * - Hashes the incoming token and looks it up in the DB.
 * - On success: marks emailVerified=true and clears the token (one-time use).
 * - Returns JSON suitable for the verify-email page to render.
 */
import { NextRequest, NextResponse } from 'next/server'
import { consumeVerificationToken } from '@/lib/auth/verification'

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token')

    if (!token || token.length < 10) {
      return NextResponse.json(
        { success: false, reason: 'INVALID', message: 'Invalid or missing verification token.' },
        { status: 400 }
      )
    }

    const result = await consumeVerificationToken(token)

    if (!result.ok) {
      const messages: Record<string, string> = {
        NOT_FOUND: 'This verification link is invalid or has already been used.',
        EXPIRED: 'This verification link has expired. Please request a new one.',
        INVALID: 'Invalid verification token.',
      }
      return NextResponse.json(
        { success: false, reason: result.reason, message: messages[result.reason] ?? 'Verification failed.' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    })
  } catch (error) {
    console.error('[/api/auth/verify-email] Error:', error)
    return NextResponse.json(
      { success: false, reason: 'SERVER_ERROR', message: 'A server error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
