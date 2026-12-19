'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { signIn } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type FormValues = z.infer<typeof schema>

function getLoginErrorMessage(errorCode: string | undefined) {
  switch (errorCode) {
    case 'CredentialsSignin':
      return 'Invalid email or password.'
    case 'Configuration':
      return 'Authentication is not configured correctly. Check AUTH_SECRET and AUTH_URL.'
    case 'CallbackRouteError':
      return 'Login service is unavailable. Check DATABASE_URL and database connectivity.'
    default:
      return 'Unable to sign in right now. Please try again.'
  }
}

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrlParam = searchParams.get('callbackUrl')
  const resetSuccess = searchParams.get('reset') === 'success'
  const callbackUrl =
    callbackUrlParam && callbackUrlParam.startsWith('/')
      ? callbackUrlParam
      : '/'
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: (zodResolver as any)(schema) as never,
  })

  const onSubmit = async (data: FormValues) => {
    try {
      setError(null)
      const result = await signIn('credentials', {
        email: data.email.trim().toLowerCase(),
        password: data.password,
        callbackUrl,
        redirect: false,
      })

      if (result?.error) {
        setError(getLoginErrorMessage(result.error))
        return
      }

      if (!result?.ok) {
        setError('Unable to sign in right now. Please try again.')
        return
      }

      router.push(callbackUrl)
      router.refresh()
    } catch {
      setError('Login request failed. Check your network and try again.')
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 sm:p-6 bg-background">
      <div className="w-full max-w-[400px] overflow-hidden rounded-xl border border-border bg-card shadow-sm dark:shadow-none">
        {/* Crisp Cobalt Brand Hairline */}
        <div className="h-[3px] w-full bg-primary" aria-hidden="true" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Left-Aligned Architectural Brand Lockup */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-lg border border-border bg-background flex items-center justify-center p-2 shrink-0">
                <Image
                  src="/logo-mark.png"
                  alt=""
                  width={36}
                  height={36}
                  priority
                  className="size-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-base font-semibold tracking-tight text-foreground leading-tight">
                  Artyx Digital
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Agency Operations &amp; Financial ERP
                </p>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Sign in to your workspace
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Use your Artyx Digital work email and password.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {resetSuccess && (
              <div
                role="status"
                className="p-3 rounded-lg bg-success/10 border border-success/25 text-xs text-success flex items-center gap-2 font-medium"
              >
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Password reset complete. Sign in with your new password.</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-foreground">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@artyxdigital.com"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className="h-10 bg-background text-sm"
                {...register('email')}
              />
              <p
                id="email-error"
                className="min-h-[1lh] text-xs text-destructive font-medium"
              >
                {errors.email?.message ?? ''}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-medium text-foreground">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  autoCorrect="off"
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className="pr-10 h-10 bg-background text-sm"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground transition-colors duration-150 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              <p
                id="password-error"
                className="min-h-[1lh] text-xs text-destructive font-medium"
              >
                {errors.password?.message ?? ''}
              </p>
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
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Authorized Artyx Digital personnel only.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
