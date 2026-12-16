'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { removeAuthToken } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { Button } from '../ui/legacy-button'

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const router = useRouter()

  const handleSignOut = () => {
    removeAuthToken()
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-24 items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">

           
          </Link>

          {/* Desktop Menu */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm">
            <Link
              href="/exercises"
              className="text-slate-600 hover:text-slate-900 transition-colors"
            >
              Exercicios
            </Link>
            <Link
              href="/history"
              className="text-slate-600 hover:text-slate-900 transition-colors"
            >
              Histórico
            </Link>
            <Button onClick={handleSignOut} variant="outline" size="sm">
              Sair
            </Button>
          </nav>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden pb-4 border-t border-slate-200">
            <nav className="flex flex-col gap-2 pt-4 text-sm">
              <Link
                href="/exercises"
                className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Exercicios
              </Link>
              <Link
                href="/history"
                className="rounded-lg px-2 py-2 text-slate-700 hover:bg-slate-100 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                Histórico
              </Link>
              <Button onClick={handleSignOut} variant="outline" size="sm" fullWidth>
                Sair
              </Button>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}

