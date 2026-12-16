'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, Lock } from 'lucide-react'

import { signIn, setAuthToken, setAuthEmail } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { FormField } from '@/components/ui/form-field'
import { Divider } from '@/components/ui/divider'
import { AuthCard } from '@/components/auth/auth-card'
import { AuthHeader } from '@/components/auth/auth-header'
import { BRAND } from '@/lib/brand'

function humanizeSignInError(message: string | undefined): string {
  const raw = (message ?? '').toLowerCase()
  if (
    raw.includes('invalid') ||
    raw.includes('credential') ||
    raw.includes('senha') ||
    raw.includes('password') ||
    raw.includes('401')
  ) {
    return 'E-mail ou senha incorretos.'
  }
  if (raw.includes('network') || raw.includes('failed to fetch')) {
    return 'Não conseguimos conectar ao servidor. Tente novamente.'
  }
  return 'Não conseguimos entrar na sua conta. Tente novamente.'
}

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionExpired, setSessionExpired] = useState(false)

  // Lido do window (e não de useSearchParams) para não exigir um boundary de
  // Suspense nesta página estática.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setSessionExpired(params.get('expired') === '1')
  }, [])

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await signIn({ email, password })
      setAuthToken(response.access_token)
      setAuthEmail(response.user.email)
      router.push('/dashboard')
    } catch (err: any) {
      setError(humanizeSignInError(err?.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard>
      <AuthHeader
        title="Boas vindas à"
        highlight={BRAND.name}
        description={
          <>
            A {BRAND.name} continua construindo o entendimento sobre você.
            <br className="hidden sm:inline" /> Sua leitura recomeça de onde
            parou.
          </>
        }
      />

      <div className="mt-6 space-y-5">

        <Divider>ou entre com e-mail</Divider>

        <form onSubmit={handleSignIn} className="space-y-4" noValidate>
          {sessionExpired && !error && (
            <div
              role="status"
              className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm text-warning"
            >
              Sua sessão expirou. Entre novamente para continuar.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <FormField label="E-mail" htmlFor="signin-email">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
              autoComplete="email"
              leftIcon={<Mail className="h-4 w-4" />}
            />
          </FormField>

          <FormField label="Senha" htmlFor="signin-password">
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              leftIcon={<Lock className="h-4 w-4" />}
            />
          </FormField>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Ainda não tem uma conta?{' '}
          <Link
            href="/auth/signup"
            className="font-medium text-primary-soft underline-offset-4 hover:underline"
          >
            Criar conta gratuita
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}
