'use client'

import { useEffect, useState, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { CheckCircle2, XCircle, Clock, Loader2, Mail, RefreshCw, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'react-hot-toast'

type Status = 'loading' | 'success' | 'expired' | 'invalid' | 'error'

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')

  const [status, setStatus] = useState<Status>('loading')
  const [message, setMessage] = useState('')
  const [resendEmail, setResendEmail] = useState('')
  const [resendLoading, setResendLoading] = useState(false)
  const [resendSent, setResendSent] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  // Verify the token on mount
  useEffect(() => {
    if (!token) {
      setStatus('invalid')
      setMessage('No verification token provided. Please check the link in your email.')
      return
    }

    let cancelled = false
    async function verify() {
      try {
        const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token!)}`)
        const data = await res.json()
        if (cancelled) return

        if (data.success) {
          setStatus('success')
          setMessage(data.message)
        } else {
          const reason = data.reason as string
          if (reason === 'EXPIRED') {
            setStatus('expired')
          } else {
            setStatus('invalid')
          }
          setMessage(data.message)
        }
      } catch {
        if (!cancelled) {
          setStatus('error')
          setMessage('A network error occurred. Please try again.')
        }
      }
    }

    verify()
    return () => { cancelled = true }
  }, [token])

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return
    const id = setInterval(() => {
      setResendCooldown(c => {
        if (c <= 1) { clearInterval(id); return 0 }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [resendCooldown])

  const handleResend = useCallback(async () => {
    if (!resendEmail.trim() || resendLoading || resendCooldown > 0) return
    setResendLoading(true)
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail.trim() }),
      })
      const data = await res.json()

      if (res.status === 429) {
        const wait = data.retryAfterSeconds ?? 300
        setResendCooldown(wait)
        toast.error(data.error || 'Please wait before trying again.')
      } else if (data.success) {
        setResendSent(true)
        setResendCooldown(300) // 5-minute cooldown
        toast.success("Verification email sent! Check your inbox.")
      } else {
        toast.error(data.error || 'Failed to resend. Please try again.')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setResendLoading(false)
    }
  }, [resendEmail, resendLoading, resendCooldown])

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)' }}>

      {/* Background glow */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 40% at 50% 50%, rgba(22,163,74,0.08) 0%, transparent 70%)'
      }} />

      <div style={{
        width: '100%', maxWidth: 480,
        background: 'rgba(30,41,59,0.95)',
        border: '1px solid rgba(51,65,85,0.8)',
        borderRadius: 20,
        padding: '40px 36px',
        boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(12px)',
        position: 'relative',
        zIndex: 1,
      }}>

        {/* Back to home */}
        <Link href="/" style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          color: '#64748b', textDecoration: 'none', fontSize: 13,
          marginBottom: 28, transition: 'color 0.2s',
        }}
          onMouseEnter={e => (e.currentTarget.style.color = '#94a3b8')}
          onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
        >
          <ArrowLeft size={14} /> Back to CivicPulse
        </Link>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 64, height: 64, borderRadius: '50%',
            background: 'linear-gradient(135deg, #16a34a, #15803d)',
            marginBottom: 16, fontSize: 28,
          }}>🌿</div>
          <h1 style={{ margin: 0, color: '#f1f5f9', fontSize: 22, fontWeight: 700 }}>
            CivicPulse
          </h1>
          <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 13 }}>
            Email Verification
          </p>
        </div>

        {/* Status card */}
        {status === 'loading' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <Loader2 size={48} color="#16a34a" style={{ animation: 'spin 1s linear infinite', marginBottom: 16 }} />
            <p style={{ color: '#94a3b8', fontSize: 15 }}>Verifying your email…</p>
          </div>
        )}

        {status === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <CheckCircle2 size={52} color="#22c55e" style={{ marginBottom: 16 }} />
            <h2 style={{ margin: '0 0 10px', color: '#f1f5f9', fontSize: 20, fontWeight: 700 }}>
              Email Verified! 🎉
            </h2>
            <p style={{ color: '#94a3b8', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
              {message}
            </p>
            <button
              onClick={() => router.push('/')}
              style={{
                width: '100%', padding: '13px 0',
                background: 'linear-gradient(135deg, #16a34a, #15803d)',
                color: '#fff', border: 'none', borderRadius: 10,
                fontSize: 15, fontWeight: 600, cursor: 'pointer',
                transition: 'opacity 0.2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.9')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
              Go to Login
            </button>
          </div>
        )}

        {(status === 'expired' || status === 'invalid' || status === 'error') && (
          <div style={{ textAlign: 'center' }}>
            {status === 'expired'
              ? <Clock size={52} color="#f59e0b" style={{ marginBottom: 16 }} />
              : <XCircle size={52} color="#ef4444" style={{ marginBottom: 16 }} />
            }
            <h2 style={{
              margin: '0 0 10px', fontSize: 20, fontWeight: 700,
              color: status === 'expired' ? '#fbbf24' : '#f87171',
            }}>
              {status === 'expired' ? 'Link Expired' : status === 'invalid' ? 'Invalid Link' : 'Something went wrong'}
            </h2>
            <p style={{ color: '#94a3b8', fontSize: 14, lineHeight: 1.6, marginBottom: 28 }}>
              {message}
            </p>

            {/* Resend section */}
            <div style={{
              background: 'rgba(15,23,42,0.6)',
              border: '1px solid rgba(51,65,85,0.6)',
              borderRadius: 12, padding: '20px',
              marginBottom: 20,
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                marginBottom: 12, color: '#94a3b8', fontSize: 13,
              }}>
                <Mail size={14} /> Request a new verification email
              </div>
              <input
                type="email"
                placeholder="Enter your email address"
                value={resendEmail}
                onChange={e => setResendEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleResend()}
                disabled={resendSent && resendCooldown > 0}
                style={{
                  width: '100%', padding: '10px 14px',
                  background: 'rgba(30,41,59,0.8)',
                  border: '1px solid rgba(71,85,105,0.6)',
                  borderRadius: 8, color: '#f1f5f9',
                  fontSize: 14, outline: 'none',
                  boxSizing: 'border-box',
                  marginBottom: 10,
                }}
              />
              {resendSent ? (
                <p style={{ color: '#22c55e', fontSize: 13, margin: 0 }}>
                  ✅ Verification email sent! Check your inbox.
                  {resendCooldown > 0 && ` (Resend in ${resendCooldown}s)`}
                </p>
              ) : (
                <button
                  onClick={handleResend}
                  disabled={resendLoading || resendCooldown > 0 || !resendEmail.trim()}
                  style={{
                    width: '100%', padding: '10px 0',
                    background: resendLoading || resendCooldown > 0 || !resendEmail.trim()
                      ? 'rgba(51,65,85,0.5)'
                      : 'linear-gradient(135deg, #16a34a, #15803d)',
                    color: resendLoading || resendCooldown > 0 || !resendEmail.trim() ? '#64748b' : '#fff',
                    border: 'none', borderRadius: 8,
                    fontSize: 14, fontWeight: 600, cursor:
                      resendLoading || resendCooldown > 0 || !resendEmail.trim() ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    transition: 'all 0.2s',
                  }}
                >
                  {resendLoading
                    ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Sending…</>
                    : resendCooldown > 0
                      ? `Wait ${resendCooldown}s`
                      : <><RefreshCw size={14} /> Resend Verification Email</>
                  }
                </button>
              )}
            </div>

            <Link href="/" style={{
              color: '#64748b', textDecoration: 'none', fontSize: 13,
            }}>
              ← Return to CivicPulse
            </Link>
          </div>
        )}

        <style>{`
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        `}</style>
      </div>
    </div>
  )
}
