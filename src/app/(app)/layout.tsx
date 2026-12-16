'use client'

import { useEffect, useState } from 'react'

import { AppShell } from '@/components/app-shell/AppShell'
import { getAuthEmail, getAuthToken, removeAuthToken } from '@/lib/auth'
import { isSessionValid } from '@/lib/auth-helpers'
import { emailToDisplayName } from '@/lib/format/greeting'

/**
 * Guard de escopo de módulo: o StrictMode invoca o effect duas vezes em dev e a
 * segunda passada já veria o token limpo, perdendo o motivo do redirect.
 * Depois do replace a página recarrega e o módulo é reavaliado do zero.
 */
let redirectingToSignIn = false

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  // null = ainda verificando; nunca renderiza a app antes de saber.
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [user, setUser] = useState<{ name: string; subtitle?: string }>({
    name: 'Dev',
  })

  useEffect(() => {
    // Sem token (ou token expirado) a app não deve renderizar o shell "logado":
    // cobre também as rotas que não fazem nenhuma chamada de dados.
    if (!isSessionValid()) {
      if (redirectingToSignIn) {
        return
      }
      redirectingToSignIn = true

      // Só avisa "sessão expirou" para quem de fato tinha um token morto;
      // quem nunca logou vai para o login sem mensagem de expiração.
      const hadToken = getAuthToken() !== null
      removeAuthToken()
      window.location.replace(hadToken ? '/auth/signin?expired=1' : '/auth/signin')
      return
    }

    setAuthed(true)

    const email = getAuthEmail()
    if (email) {
      setUser({ name: emailToDisplayName(email), subtitle: email })
    }
  }, [])

  if (!authed) {
    return null
  }

  return <AppShell user={user}>{children}</AppShell>
}
