import { newestFirst, taxPart } from './reports'
import type { Entry, Job, Store } from './types'

/** One cell. Excel would run text that starts like a formula, so that gets a quote mark in front. */
const cell = (value: string | number) => {
  if (typeof value === 'number') return (value / 100).toFixed(2)
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** A table for Excel, Google Sheets or an accountant, oldest first. */
export function exportCsv(kind: Entry['kind'], entries: Entry[], stores: Store[], jobs: Job[]) {
  const store = new Map(stores.map((s) => [s.id, s.name]))
  const job = new Map(jobs.map((j) => [j.id, j]))
  const rows = entries.filter((e) => e.kind === kind).sort(newestFirst).reverse().map((e) => {
    const its = e.jobId ? job.get(e.jobId) : undefined
    const start = [e.date, e.side === 'truck' ? 'Food truck' : 'Catering']
    const end = [its?.client ?? '', e.note ?? '']
    return kind === 'sale'
      ? [...start, e.method, ...end, e.amount, taxPart(e, its)]
      : [...start, e.category ?? '', (e.storeId && store.get(e.storeId)) ?? '', e.method, ...end, e.photo ? 'Yes' : 'No', e.amount]
  })
  const head = kind === 'sale'
    ? ['Date', 'For', 'Paid with', 'Catering job', 'Note', 'Amount', 'Sales tax in it']
    : ['Date', 'For', 'Category', 'Store', 'Paid with', 'Catering job', 'Note', 'Receipt photo', 'Amount']
  // The mark in front tells Excel that the file has accents.
  return `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}
