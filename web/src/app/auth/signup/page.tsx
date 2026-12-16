'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mail, Lock } from 'lucide-react'

import { signUp, setAuthToken, setAuthEmail } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { FormField } from '@/components/ui/form-field'
import { Divider } from '@/components/ui/divider'
import { AuthCard } from '@/components/auth/auth-card'
import { AuthHeader } from '@/components/auth/auth-header'
import { BRAND } from '@/lib/brand'

function humanizeSignUpError(message: string | undefined): string {
  const raw = (message ?? '').toLowerCase()
  if (
    raw.includes('already') ||
    raw.includes('exist') ||
    raw.includes('duplicate') ||
    raw.includes('409')
  ) {
    return 'Já existe uma conta com esse e-mail.'
  }
  if (raw.includes('network') || raw.includes('failed to fetch')) {
    return 'Não conseguimos conectar ao servidor. Tente novamente.'
  }
  return 'Não conseguimos criar sua conta. Tente novamente.'
}

export default function SignUpPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')

  const validate = (): boolean => {
    let ok = true
    setPasswordError('')
    setConfirmError('')

    if (password.length < 6) {
      setPasswordError('A senha deve ter pelo menos 6 caracteres.')
      ok = false
    }
    if (password !== confirmPassword) {
      setConfirmError('As senhas não coincidem.')
      ok = false
    }
    return ok
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!validate()) return

    setLoading(true)
    try {
      const response = await signUp({ email, password })
      setAuthToken(response.access_token)
      setAuthEmail(response.user.email)
      router.push('/dashboard')
    } catch (err: any) {
      setError(humanizeSignUpError(err?.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard>
      <AuthHeader
        title="Crie sua conta na"
        highlight={BRAND.name}
        description={`Em poucos minutos, a ${BRAND.name} começa a construir o entendimento sobre você.`}
      />

      <div className="mt-8 space-y-6">

        <Divider>ou cadastre-se com e-mail</Divider>

        <form onSubmit={handleSignUp} className="space-y-5" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <FormField label="E-mail" htmlFor="signup-email">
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

          <FormField
            label="Senha"
            htmlFor="signup-password"
            error={passwordError}
            hint={!passwordError ? 'Mínimo de 6 caracteres.' : undefined}
          >
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
              state={passwordError ? 'error' : 'default'}
              leftIcon={<Lock className="h-4 w-4" />}
            />
          </FormField>

          <FormField
            label="Confirmar senha"
            htmlFor="signup-confirm"
            error={confirmError}
          >
            <PasswordInput
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="new-password"
              state={confirmError ? 'error' : 'default'}
              leftIcon={<Lock className="h-4 w-4" />}
            />
          </FormField>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading ? 'Criando conta...' : 'Criar minha conta'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Já tem uma conta?{' '}
          <Link
            href="/auth/signin"
            className="font-medium text-primary-soft underline-offset-4 hover:underline"
          >
            Entrar
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}
