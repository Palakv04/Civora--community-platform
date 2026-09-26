/**
 * Email verification token helpers.
 * Security model:
 *  - A cryptographically random 32-byte token is generated and given to the user.
 *  - Only the SHA-256 hash of the token is stored in the DB.
 *  - The raw token is NEVER logged or stored.
 *  - Tokens expire after 24 hours.
 *  - Tokens are one-time-use: after successful verification the hash is cleared.
 */

import { randomBytes, createHash } from 'crypto';
import { db } from '@/utils/db/dbConfig';
import { Users } from '@/utils/db/schema';
import { eq } from 'drizzle-orm';

const TOKEN_EXPIRY_HOURS = 24;
// Rate-limit resend: minimum interval between sends (minutes)
export const RESEND_COOLDOWN_MINUTES = 5;

/** Generate a URL-safe 48-character hex token and its SHA-256 hash. */
export function generateVerificationToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('hex'); // 64 hex chars
  const hash = createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

/** Hash an incoming token for DB lookup. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Store a new verification token for a user.
 * Overwrites any existing token (old one becomes invalid automatically).
 */
export async function storeVerificationToken(userId: number, hash: string): Promise<void> {
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
  await db
    .update(Users)
    .set({
      verificationTokenHash: hash,
      verificationTokenExpiresAt: expiresAt,
      verificationTokenSentAt: new Date(),
    })
    .where(eq(Users.id, userId))
    .execute();
}

export type VerifyTokenResult =
  | { ok: true; userId: number }
  | { ok: false; reason: 'NOT_FOUND' | 'EXPIRED' | 'INVALID' };

/**
 * Verify a token and, on success, mark the account as verified and clear the token.
 * Returns ok:true with userId on success; ok:false with reason on failure.
 */
export async function consumeVerificationToken(rawToken: string): Promise<VerifyTokenResult> {
  const hash = hashToken(rawToken);

  const [user] = await db
    .select({
      id: Users.id,
      verificationTokenHash: Users.verificationTokenHash,
      verificationTokenExpiresAt: Users.verificationTokenExpiresAt,
      emailVerified: Users.emailVerified,
    })
    .from(Users)
    .where(eq(Users.verificationTokenHash, hash))
    .execute();

  if (!user) return { ok: false, reason: 'NOT_FOUND' };

  if (!user.verificationTokenExpiresAt || new Date() > user.verificationTokenExpiresAt) {
    return { ok: false, reason: 'EXPIRED' };
  }

  // Mark verified and clear token (one-time use)
  await db
    .update(Users)
    .set({
      emailVerified: true,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
    })
    .where(eq(Users.id, user.id))
    .execute();

  return { ok: true, userId: user.id };
}

/**
 * Check if a resend is allowed for the given user.
 * Returns null if allowed, or the Date when the next send is permitted.
 */
export function resendCooldownUntil(sentAt: Date | null): Date | null {
  if (!sentAt) return null;
  const cooldownEnd = new Date(sentAt.getTime() + RESEND_COOLDOWN_MINUTES * 60 * 1000);
  return new Date() < cooldownEnd ? cooldownEnd : null;
}
