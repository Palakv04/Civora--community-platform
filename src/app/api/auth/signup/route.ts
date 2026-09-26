/**
 * POST /api/auth/signup
 * Creates a new citizen account, generates a secure verification token,
 * and sends a verification email. Does NOT log the user in.
 */
import { NextRequest, NextResponse } from 'next/server'
import { SignupSchema } from '@/lib/validation/auth.schema'
import { createUserWithPassword } from '@/utils/db/actions'
import { sendVerificationEmail } from '@/lib/email'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Validate input with Zod
    const parsed = SignupSchema.safeParse({ ...body, role: 'citizen' })
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Invalid input'
      return NextResponse.json({ error: firstError }, { status: 400 })
    }

    const { email, name, password } = parsed.data

    const result = await createUserWithPassword(
      email.trim().toLowerCase(),
      name.trim(),
      password
    )

    if ('error' in result) {
      if (result.error === 'EMAIL_EXISTS') {
        return NextResponse.json(
          { error: 'An account with this email already exists. Try signing in.' },
          { status: 409 }
        )
      }
      return NextResponse.json({ error: 'Signup failed. Please try again.' }, { status: 500 })
    }

    // Send verification email — non-blocking: if email fails, log but don't crash signup
    try {
      await sendVerificationEmail(result.user.email, result.user.name, result.verificationToken)
    } catch (emailErr) {
      // Never log the raw token
      console.error('[/api/auth/signup] Failed to send verification email:', (emailErr as Error).message)
      // Still return success — user can resend
    }

    return NextResponse.json(
      {
        success: true,
        message: "We've sent a verification email. Please check your inbox and verify your email before logging in.",
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[/api/auth/signup] Error:', error)
    return NextResponse.json({ error: 'Server error during signup' }, { status: 500 })
  }
}
