'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  requestPasswordReset,
  resetPasswordWithEmailCode,
} from '@/lib/actions/password-reset'

export default function ForgotPasswordPage() {
  const router = useRouter()

  const [step, setStep] = useState<'request' | 'verify'>('request')
  const [email, setEmail] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [devPreview, setDevPreview] = useState<{
    resetUrl: string
    otpCode: string
  } | null>(null)

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfoMessage(null)
    setDevPreview(null)

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
      setError('Please enter your work email address.')
      return
    }

    setLoading(true)
    try {
      const res = await requestPasswordReset(cleanEmail)
      if (!res.success) {
        setError(res.error)
        return
      }
      setInfoMessage(res.data.message)
      if (res.data.devPreview) {
        setDevPreview(res.data.devPreview)
      }
      setStep('verify')
    } catch {
      setError('Request failed. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      const res = await resetPasswordWithEmailCode(email, otpCode, newPassword)
      if (!res.success) {
        setError(res.error)
        return
      }
      router.push('/login?reset=success')
    } catch {
      setError('Failed to reset password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 sm:p-6 bg-background">
      <div className="w-full max-w-[440px] overflow-hidden rounded-xl border border-border bg-card shadow-sm dark:shadow-none">
        <div className="h-[3px] w-full bg-primary" aria-hidden="true" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Brand Header */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg border border-border bg-background flex items-center justify-center p-1.5 shrink-0">
                <Image
                  src="/logo-mark.png"
                  alt=""
                  width={32}
                  height={32}
                  priority
                  className="size-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-foreground leading-tight">
                  Artyx Digital
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Account recovery
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {step === 'request' ? 'Reset your password' : 'Enter verification code'}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                {step === 'request'
                  ? 'Enter your work email to receive a reset link and 6-digit verification code.'
                  : 'Open the link in your email or enter the 6-digit code below.'}
              </p>
            </div>
          </div>

          {/* Step 1: Enter Email */}
          {step === 'request' && (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-foreground">
                  Work email address
                </Label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setError(null)
                    }}
                    placeholder="name@artyxdigital.com"
                    autoComplete="email"
                    className="h-10 pl-9 bg-background text-sm"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive flex items-start gap-2 font-medium"
                >
                  <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full text-sm font-semibold"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Sending reset instructions…</span>
                  </>
                ) : (
                  'Send reset link and code'
                )}
              </Button>

              <div className="p-3 rounded-lg bg-muted/60 border border-border text-xs text-muted-foreground flex items-start gap-2.5">
                <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Email password reset is available for staff roles (Admin, Manager, Accountant, HR, Cashier, Technician).{' '}
                  <strong className="font-medium text-foreground">Super Admin</strong> accounts are excluded for security.
                </span>
              </div>
            </form>
          )}

          {/* Step 2: Enter 6-digit OTP + New Password */}
          {step === 'verify' && (
            <form onSubmit={handleVerifyAndReset} className="space-y-4">
              {infoMessage && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-success/10 border border-success/25 text-xs text-success flex items-start gap-2"
                >
                  <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {devPreview && (
                <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 text-xs space-y-1.5">
                  <p className="font-semibold text-warning">
                    Local dev preview (SMTP not configured)
                  </p>
                  <p className="text-muted-foreground">
                    6-digit code:{' '}
                    <strong className="font-mono text-foreground text-sm tracking-widest tabular-nums">
                      {devPreview.otpCode}
                    </strong>
                  </p>
                  <Link
                    href={devPreview.resetUrl.replace(/^https?:\/\/[^/]+/, '')}
                    className="inline-block text-primary hover:underline font-medium"
                  >
                    Open direct reset link
                  </Link>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="otp" className="text-xs font-medium text-foreground">
                  6-digit verification code
                </Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    setError(null)
                  }}
                  placeholder="123456"
                  className="h-10 bg-background text-center font-mono text-base tracking-[0.35em] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newPassword" className="text-xs font-medium text-foreground">
                  New password
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      setError(null)
                    }}
                    placeholder="At least 6 characters"
                    className="pr-10 h-10 bg-background text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-medium text-foreground">
                  Confirm new password
                </Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value)
                    setError(null)
                  }}
                  placeholder="Re-enter new password"
                  className="h-10 bg-background text-sm"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive font-medium"
                >
                  {error}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full text-sm font-semibold"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Updating password…</span>
                  </>
                ) : (
                  'Reset password'
                )}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setStep('request')
                  setError(null)
                  setOtpCode('')
                }}
                className="w-full text-center text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Use a different email or resend code
              </button>
            </form>
          )}

          {/* Back to Login */}
          <div className="pt-4 border-t border-border">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors duration-150"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to sign in</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
