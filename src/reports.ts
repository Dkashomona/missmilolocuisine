import type { Entry, Job, Method } from './types'

/** The gain leaves out the sales tax that was collected, because it belongs to the state. */
export interface Totals { sold: number; spent: number; tax: number; gain: number }

export function totals(entries: Entry[]): Totals {
  let sold = 0
  let spent = 0
  let tax = 0
  for (const e of entries) {
    tax += e.tax ?? 0
    if (e.kind === 'sale') sold += e.amount
    else spent += e.amount
  }
  return { sold, spent, tax, gain: sold - spent - tax }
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

type Taxed = Pick<Job, 'price' | 'taxRate'>
export const jobTax = ({ price, taxRate = 0 }: Taxed) => Math.round((price * taxRate) / 10_000)

/** The sales tax inside one payment for a job. */
export const taxPart = (e: Entry, job?: Job) =>
  e.kind === 'sale' && job?.taxRate ? Math.round((e.amount * job.taxRate) / (10_000 + job.taxRate)) : 0

export function withTax(entries: Entry[], jobs: Job[]): Entry[] {
  const byId = new Map(jobs.filter((j) => j.taxRate).map((j) => [j.id, j]))
  return entries.map((e) => ({ ...e, tax: taxPart(e, e.jobId ? byId.get(e.jobId) : undefined) || undefined }))
}

export interface JobMoney extends Totals { taxDue: number; total: number; owed: number }

/** Money really received and spent on one catering job. */
export function jobMoney(job: Job, entries: Entry[]): JobMoney {
  const t = totals(entries.filter((e) => e.jobId === job.id))
  const taxDue = jobTax(job)
  const total = job.price + taxDue
  return { ...t, taxDue, total, owed: job.status === 'Cancelled' ? 0 : Math.max(0, total - t.sold) }
}

/** The question before a job goes away. Its money goes with it, so the totals stay true. */
export function askDropJob(job: Job, entries: Entry[]) {
  const n = entries.filter((e) => e.jobId === job.id).length
  return n ? `Delete ${job.client} and its ${n === 1 ? 'payment or expense' : `${n} payments and expenses`}? To keep the money in your totals, mark the job Cancelled instead.` : `Delete ${job.client}?`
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
