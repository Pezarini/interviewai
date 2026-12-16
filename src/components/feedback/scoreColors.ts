export function scoreHex(score: number): string {
  if (score < 35) return '#ef4444' // red-500 — below expected
  if (score < 55) return '#f59e0b' // amber-500 — basic
  if (score < 70) return '#0ea5e9' // sky-500 — solid
  return '#10b981' // emerald-500 — above the bar
}

// Rótulo de banda (puramente visual; mesmos thresholds de scoreHex).
export function scoreBandLabel(score: number): string {
  if (score < 35) return 'Abaixo do esperado'
  if (score < 55) return 'Em desenvolvimento'
  if (score < 70) return 'Bom desempenho'
  return 'Excelente'
}
