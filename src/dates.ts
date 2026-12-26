const pad = (n: number) => String(n).padStart(2, '0')

export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

export const fromDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(day: string, n: number) {
  const d = fromDay(day)
  d.setDate(d.getDate() + n)
  return toDay(d)
}

export function niceDay(day: string, today: string) {
  if (day === today) return 'Today'
  if (day === addDays(today, -1)) return 'Yesterday'
  if (day === addDays(today, 1)) return 'Tomorrow'
  const d = fromDay(day)
  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return d.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: sameYear ? undefined : 'numeric',
  })
}

export const niceTime = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function niceMinutes(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ') || '0 min'
}

/** When to start cooking so that prep ends at the event time. */
export function prepStart(day: string, time: string, minutes: number) {
  const d = fromDay(day)
  const [h, m] = time.split(':').map(Number)
  d.setHours(h, m - minutes)
  return { day: toDay(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }
}

export const PERIODS = ['Today', 'Week', 'Month'] as const
export type Period = (typeof PERIODS)[number]

/** First and last day, both included. Weeks start on Sunday. */
export function periodRange(period: Period, today: string): [string, string] {
  if (period === 'Today') return [today, today]
  if (period === 'Week') {
    const start = addDays(today, -fromDay(today).getDay())
    return [start, addDays(start, 6)]
  }
  const d = fromDay(today)
  return [toDay(new Date(d.getFullYear(), d.getMonth(), 1)), toDay(new Date(d.getFullYear(), d.getMonth() + 1, 0))]
}
