/**
 * POST /api/auth/resend-verification
 * Body: { email: string }
 *
 * Security considerations:
 * - Rate limited: 5-minute cooldown per account to prevent email spam.
 * - Account enumeration protection: always returns 200 even if email not found.
 * - Invalidates the previous token before issuing a new one.
 * - Never reveals raw token in logs or responses.
 */
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/utils/db/dbConfig'
import { Users } from '@/utils/db/schema'
import { sql } from 'drizzle-orm'
import {
  generateVerificationToken,
  storeVerificationToken,
  resendCooldownUntil,
  RESEND_COOLDOWN_MINUTES,
} from '@/lib/auth/verification'
import { sendVerificationEmail } from '@/lib/email'

// Generic response — never reveals whether the email exists (enumeration protection)
const GENERIC_OK = {
  success: true,
  message: "If an unverified account exists for that email, we've sent a new verification link.",
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : null

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Valid email required.' }, { status: 400 })
    }

    // Look up user
    const [user] = await db
      .select()
      .from(Users)
      .where(sql`lower(${Users.email}) = lower(${email})`)
      .execute()

    // Enumeration protection — always 200 if user not found or already verified
    if (!user || user.emailVerified) {
      return NextResponse.json(GENERIC_OK)
    }

    // Rate limiting: check cooldown
    const cooldownUntil = resendCooldownUntil(user.verificationTokenSentAt ?? null)
    if (cooldownUntil) {
      const secondsLeft = Math.ceil((cooldownUntil.getTime() - Date.now()) / 1000)
      return NextResponse.json(
        {
          error: `Please wait ${secondsLeft} seconds before requesting another verification email.`,
          retryAfterSeconds: secondsLeft,
        },
        { status: 429 }
      )
    }

    // Generate new token (old one becomes invalid — hash replaced in DB)
    const { token, hash } = generateVerificationToken()
    await storeVerificationToken(user.id, hash)

    // Send email
    try {
      await sendVerificationEmail(user.email, user.name, token)
    } catch (emailErr) {
      console.error('[/api/auth/resend-verification] Email send failed:', (emailErr as Error).message)
      // Still return 200 to avoid enumeration; user can retry after cooldown
    }

    return NextResponse.json(GENERIC_OK)
  } catch (error) {
    console.error('[/api/auth/resend-verification] Error:', error)
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 })
  }
}
