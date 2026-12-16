/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  // Sem marketing (padrão), a raiz abre o login. Ver src/lib/flags.ts.
  async redirects() {
    if (process.env.NEXT_PUBLIC_ENABLE_MARKETING === 'true') return []
    return [{ source: '/', destination: '/auth/signin', permanent: false }]
  },
}

module.exports = nextConfig

