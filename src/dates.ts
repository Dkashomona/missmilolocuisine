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

export const longDay = (day: string) =>
  fromDay(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })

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

export const UNITS = ['Day', 'Week', 'Month', '3 months', 'Year'] as const
export type Unit = (typeof UNITS)[number]

/** First and last day of the day, week, month, quarter or year that holds this day. */
export function unitRange(unit: Unit, day: string): [string, string] {
  if (unit === 'Day') return [day, day]
  if (unit === 'Week' || unit === 'Month') return periodRange(unit, day)
  const d = fromDay(day)
  const [start, months] = unit === 'Year' ? [0, 12] : [Math.floor(d.getMonth() / 3) * 3, 3]
  return [toDay(new Date(d.getFullYear(), start, 1)), toDay(new Date(d.getFullYear(), start + months, 0))]
}

/** The last `count` units in time order, ending `back` units before today's. */
export function lastUnits(unit: Unit, today: string, count: number, back = 0) {
  const list: [string, string][] = []
  let range = unitRange(unit, today)
  for (let i = 0; i < back + count; i++) {
    if (i >= back) list.unshift(range)
    range = unitRange(unit, addDays(range[0], -1))
  }
  return list
}

export function unitName(unit: Unit, [from, to]: [string, string], short = false) {
  const show = (day: string, o: Intl.DateTimeFormatOptions) => fromDay(day).toLocaleDateString('en-US', o)
  if (unit === 'Year') return from.slice(0, 4)
  if (unit === 'Month') return show(from, short ? { month: 'short' } : { month: 'long', year: 'numeric' })
  if (unit === '3 months') return short ? show(from, { month: 'short' }) : `${show(from, { month: 'short' })} to ${show(to, { month: 'short', year: 'numeric' })}`
  if (short) return show(from, { month: 'numeric', day: 'numeric' })
  if (unit === 'Day') return show(from, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  return `${show(from, { month: 'short', day: 'numeric' })} to ${show(to, { month: 'short', day: 'numeric', year: 'numeric' })}`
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
