/**
 * Landing, preços, recursos e a oferta do plano Pro. Desligado por padrão: a
 * raiz abre o login. Para ligar, defina NEXT_PUBLIC_ENABLE_MARKETING=true e
 * gere o build de novo (o Next grava o valor durante o build).
 */
export const MARKETING_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_MARKETING === 'true'
