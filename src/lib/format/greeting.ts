export function emailToDisplayName(email: string | null | undefined): string {
  if (!email) return 'dev'
  const local = email.split('@')[0] ?? ''
  if (!local) return 'dev'

  const cleaned = local.replace(/[._-]+/g, ' ').trim()
  if (!cleaned) return 'dev'

  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export type TimeOfDay = 'morning' | 'afternoon' | 'evening'

export function timeOfDay(date: Date = new Date()): TimeOfDay {
  const h = date.getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

const greetingByTime: Record<TimeOfDay, string> = {
  morning: 'Bom dia',
  afternoon: 'Boa tarde',
  evening: 'Boa noite',
}

export function timeOfDayGreeting(date: Date = new Date()): string {
  return greetingByTime[timeOfDay(date)]
}
