import type { Entry, Job, Method } from './types'

export interface Totals { sold: number; spent: number; gain: number }

export function totals(entries: Entry[]): Totals {
  let sold = 0
  let spent = 0
  for (const e of entries) {
    if (e.kind === 'sale') sold += e.amount
    else spent += e.amount
  }
  return { sold, spent, gain: sold - spent }
}

export const inside = (e: { date: string }, [from, to]: [string, string]) => e.date >= from && e.date <= to
export const between = (entries: Entry[], range: [string, string]) => entries.filter((e) => inside(e, range))

export function salesByMethod(entries: Entry[]): [Method, number][] {
  const sums = new Map<Method, number>()
  for (const e of entries) if (e.kind === 'sale') sums.set(e.method, (sums.get(e.method) ?? 0) + e.amount)
  return [...sums].sort((a, b) => b[1] - a[1])
}

/** Spending added up by any name, biggest first. */
export function spendingBy(entries: Entry[], name: (e: Entry) => string): [string, number][] {
  const sums = new Map<string, number>()
  for (const e of entries) if (e.kind === 'expense') sums.set(name(e), (sums.get(name(e)) ?? 0) + e.amount)
  return [...sums].sort((a, b) => b[1] - a[1])
}

export interface JobMoney extends Totals { owed: number }

/** Money really received and spent on one catering job. */
export function jobMoney(job: Job, entries: Entry[]): JobMoney {
  const t = totals(entries.filter((e) => e.jobId === job.id))
  return { ...t, owed: job.status === 'Cancelled' ? 0 : Math.max(0, job.price - t.sold) }
}

export function storeSpending(storeId: string, entries: Entry[]) {
  const mine = entries.filter((e) => e.storeId === storeId && e.kind === 'expense')
  return {
    spent: totals(mine).spent,
    visits: mine.length,
    last: mine.reduce((max, e) => (e.date > max ? e.date : max), ''),
  }
}

export function dueReminders(jobs: Job[], until: string) {
  return jobs
    .filter((j) => j.status !== 'Cancelled')
    .flatMap((job) => job.reminders.filter((r) => !r.done && r.date <= until).map((reminder) => ({ job, reminder })))
    .sort((a, b) => a.reminder.date.localeCompare(b.reminder.date))
}

/** Newest first: by day, then by when it was typed in. */
export const newestFirst = (a: Entry, b: Entry) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
