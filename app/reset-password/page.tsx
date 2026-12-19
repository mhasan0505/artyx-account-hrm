'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  resetPasswordWithToken,
  validateResetToken,
} from '@/lib/actions/password-reset'

export default function ResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''

  const [checking, setChecking] = useState(true)
  const [tokenValid, setTokenValid] = useState(false)
  const [accountInfo, setAccountInfo] = useState<{ email: string; name: string } | null>(null)
  const [tokenError, setTokenError] = useState<string | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function verify() {
      if (!token) {
        setTokenError('Missing password reset token. Please request a new reset link.')
        setChecking(false)
        return
      }
      try {
        const res = await validateResetToken(token)
        if (!active) return
        if (!res.success) {
          setTokenError(res.error)
          setTokenValid(false)
        } else {
          setAccountInfo(res.data)
          setTokenValid(true)
        }
      } catch {
        if (active) setTokenError('Failed to verify reset link.')
      } finally {
        if (active) setChecking(false)
      }
    }
    verify()
    return () => {
      active = false
    }
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (newPassword.length < 6) {
      setFormError('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await resetPasswordWithToken(token, newPassword)
      if (!res.success) {
        setFormError(res.error)
        return
      }
      router.push('/login?reset=success')
    } catch {
      setFormError('Unable to update password right now. Please try again.')
    } finally {
      setSubmitting(false)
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
                  Password update
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Set a new password
              </h1>
              {accountInfo && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Updating access for <strong className="font-medium text-foreground">{accountInfo.name}</strong> ({accountInfo.email})
                </p>
              )}
            </div>
          </div>

          {checking ? (
            <div className="py-10 flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="size-5 animate-spin text-primary" />
              <span className="text-xs font-medium">Verifying reset link…</span>
            </div>
          ) : !tokenValid ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive flex items-start gap-2.5"
              >
                <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                <span>{tokenError || 'This password reset link is invalid or expired.'}</span>
              </div>
              <Button asChild size="lg" className="w-full text-sm font-semibold">
                <Link href="/forgot-password">Request a new reset link</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    autoFocus
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value)
                      setFormError(null)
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
                    setFormError(null)
                  }}
                  placeholder="Re-enter new password"
                  className="h-10 bg-background text-sm"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive font-medium"
                >
                  {formError}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full text-sm font-semibold"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Saving new password…</span>
                  </>
                ) : (
                  'Update password'
                )}
              </Button>
            </form>
          )}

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
