import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        // ===== New tokenized (consumed via CSS vars; respect .legacy-light scope) =====
        background: 'hsl(var(--background))',
        surface: 'hsl(var(--surface))',
        'surface-hover': 'hsl(var(--surface-hover))',
        elevated: 'hsl(var(--elevated))',
        foreground: 'hsl(var(--foreground))',
        'muted-foreground': 'hsl(var(--muted-foreground))',
        'subtle-foreground': 'hsl(var(--subtle-foreground))',
        border: 'hsl(var(--border))',
        'border-strong': 'hsl(var(--border-strong))',
        ring: 'hsl(var(--ring))',
        success: 'hsl(var(--success))',
        'success-soft': 'hsl(var(--success-soft))',
        warning: 'hsl(var(--warning))',
        danger: 'hsl(var(--danger))',
        'danger-soft': 'hsl(var(--danger-soft))',
        info: 'hsl(var(--info))',
        'accent-violet': 'hsl(var(--accent-violet))',

        // Controles da janela do produto e sintaxe do código — deliberadamente
        // desacoplados das cores semânticas (ver theme.css).
        window: {
          close: 'hsl(var(--window-close))',
          minimize: 'hsl(var(--window-minimize))',
          zoom: 'hsl(var(--window-zoom))',
        },
        code: {
          keyword: 'hsl(var(--code-keyword))',
          function: 'hsl(var(--code-function))',
          string: 'hsl(var(--code-string))',
          punctuation: 'hsl(var(--code-punctuation))',
        },

        // ===== Primary =====
        // Só tokens semânticos: nenhum hex de marca fora da camada de token.
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          hover: 'hsl(var(--primary-hover))',
          soft: 'hsl(var(--primary-soft))',
          foreground: 'hsl(var(--primary-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 4px)',
        sm: 'calc(var(--radius) - 8px)',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui'],
      },
      boxShadow: {
        // Sombras neutras: o tint navy (#020617) foi removido junto com a
        // migração Dark Navy → Dark Neutral. Alfas preservados.
        card: '0 1px 2px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(0, 0, 0, 0.25)',
        'card-hover':
          '0 4px 12px rgba(0, 0, 0, 0.5), 0 16px 40px rgba(0, 0, 0, 0.35)',
        'inner-border': 'inset 0 0 0 1px hsl(var(--border) / 0.6)',
        // Glows derivam do token — não podem divergir se `--primary` mudar.
        'glow-primary':
          '0 0 0 1px hsl(var(--primary) / 0.35), 0 0 40px -8px hsl(var(--primary) / 0.45)',
        'glow-soft': '0 0 80px -20px hsl(var(--primary) / 0.35)',
        'input-focus':
          '0 0 0 1px hsl(var(--primary) / 0.45), 0 0 0 4px hsl(var(--primary) / 0.12)',
      },
      backgroundImage: {
        'brand-gradient':
          'linear-gradient(135deg, hsl(var(--primary-soft)) 0%, hsl(var(--primary)) 100%)',
        'hero-aurora':
          'radial-gradient(at top left, hsl(var(--primary) / 0.25), transparent 40%), radial-gradient(at bottom right, hsl(var(--accent-violet) / 0.18), transparent 50%)',
        'kpi-sheen':
          'linear-gradient(180deg, hsl(var(--elevated)) 0%, hsl(var(--surface)) 100%)',
        'shimmer-gradient':
          'linear-gradient(90deg, transparent 0%, hsl(var(--border) / 0.35) 50%, transparent 100%)',
        // `grid-faint` saiu com o Hero antigo, seu único consumidor.
        'dots-faint':
          'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
      },
      backgroundSize: {
        'dots-22': '22px 22px',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.5' },
          '50%': { transform: 'scale(1.04)', opacity: '0.75' },
        },
        // ===== Ambiente do Hero =====
        // `breathe` (6s, escala 1.04, opacidade oscilando) é rápido e forte
        // demais para atmosfera, e é consumido por auth/onboarding — não pode
        // ser alterado. Estes são os equivalentes subliminares.
        //
        // 26s / 19s / 23s: os períodos não têm divisor comum pequeno, então o
        // par de luzes leva minutos para voltar a coincidir. Ciclos que
        // ressincronizam são o que faz um loop ser NOTADO.
        //
        // Só transform: nada de filtro, sombra ou geometria (R10).
        'drift-slow': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0)' },
          '50%': { transform: 'translate3d(1.4%, -1.1%, 0)' },
        },
        'drift-slower': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0)' },
          '50%': { transform: 'translate3d(-1.1%, 1.3%, 0)' },
        },
        'plate-breathe': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.014)' },
        },
        'typing-dot': {
          '0%, 60%, 100%': { transform: 'translateY(0)', opacity: '0.4' },
          '30%': { transform: 'translateY(-3px)', opacity: '1' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 400ms var(--ease-out-expo) both',
        'pulse-soft': 'pulse-soft 2.4s ease-in-out infinite',
        breathe: 'breathe 6s ease-in-out infinite',
        'drift-slow': 'drift-slow 26s ease-in-out infinite',
        'drift-slower': 'drift-slower 19s ease-in-out infinite',
        'plate-breathe': 'plate-breathe 23s ease-in-out infinite',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
