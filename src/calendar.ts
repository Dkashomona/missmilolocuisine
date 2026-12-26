import type { Rows } from './data/backend'
import { fromDay, toDay } from './dates'
import type { DayOff, Job } from './types'

export type DayState = 'Free' | 'Asking' | 'Booked' | 'Not available'

/** What is on one day. A cancelled job leaves the day free. */
export function dayInfo(day: string, { jobs, daysOff }: Pick<Rows, 'jobs' | 'daysOff'>): { state: DayState; jobs: Job[]; off?: DayOff } {
  const mine = jobs.filter((j) => j.date === day && j.status !== 'Cancelled').sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const off = daysOff.find((d) => d.id === day)
  const state = off ? 'Not available' : mine.some((j) => j.status !== 'Asking') ? 'Booked' : mine.length ? 'Asking' : 'Free'
  return { state, jobs: mine, off }
}

/** The weeks of a month, from Sunday. Empty places are days of other months. */
export function monthWeeks(first: string): (string | undefined)[][] {
  const d = fromDay(first)
  const [year, month] = [d.getFullYear(), d.getMonth()]
  const days = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((d.getDay() + days) / 7) * 7 }, (_, i) => {
    const n = i - d.getDay() + 1
    return n >= 1 && n <= days ? toDay(new Date(year, month, n)) : undefined
  })
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
}

export function addMonths(first: string, n: number) {
  const d = fromDay(first)
  return toDay(new Date(d.getFullYear(), d.getMonth() + n, 1))
}

/** A warning for the job form when the day is already taken. */
export function busyText(day: string, rows: Pick<Rows, 'jobs' | 'daysOff'>, jobId?: string) {
  const { off, jobs } = dayInfo(day, { ...rows, jobs: rows.jobs.filter((j) => j.id !== jobId) })
  return [
    off && `This day is marked not available${off.note ? `: ${off.note}` : ''}.`,
    jobs.length > 0 && `Already on this day: ${jobs.map((j) => `${j.client} (${j.status.toLowerCase()})`).join(', ')}.`,
  ].filter(Boolean).join(' ')
}
