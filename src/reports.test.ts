import { describe, expect, it } from 'vitest'
import { niceMinutes, periodRange, prepStart } from './dates'
import { parseMoney } from './money'
import { between, dueReminders, jobMoney, salesByMethod, storeSpending, totals } from './reports'
import type { Entry, Job } from './types'

const entry = (e: Partial<Entry>): Entry => ({
  id: 'x', kind: 'sale', side: 'truck', date: '2026-12-26', amount: 1000, method: 'Cash', createdAt: 0, ...e,
})
const job: Job = {
  id: 'j', client: 'Ada', date: '2026-12-27', guests: 40, prepMinutes: 240, price: 90000, status: 'Booked',
  reminders: [
    { id: 'a', text: 'Shop', date: '2026-12-25', done: false },
    { id: 'b', text: 'Call', date: '2026-12-24', done: true },
    { id: 'c', text: 'Load', date: '2026-12-27', done: false },
  ],
}

describe('money', () => {
  it('reads amounts as people type them', () => {
    expect(parseMoney('$1,234.5')).toBe(123450)
    expect(parseMoney('12')).toBe(1200)
    expect(parseMoney('.99')).toBe(99)
    expect(parseMoney('19.99')).toBe(1999)
  })
  it('refuses anything unclear', () => {
    for (const s of ['', '.', '-5', '1,2', '12.345', '12a']) expect(parseMoney(s)).toBeNull()
  })
})

describe('periods', () => {
  it('starts the week on Sunday and crosses years', () => {
    expect(periodRange('Week', '2027-01-01')).toEqual(['2026-12-27', '2027-01-02'])
    expect(periodRange('Month', '2028-02-10')).toEqual(['2028-02-01', '2028-02-29'])
  })
  it('works back from the event to the start of prep', () => {
    expect(prepStart('2026-12-27', '02:00', 240)).toEqual({ day: '2026-12-26', time: '22:00' })
    expect(niceMinutes(150)).toBe('2 hr 30 min')
  })
})

describe('totals', () => {
  const entries = [
    entry({ amount: 5000, method: 'Square' }),
    entry({ amount: 2000 }),
    entry({ kind: 'expense', amount: 3000, method: 'Card', storeId: 's' }),
    entry({ side: 'catering', jobId: 'j', amount: 40000, method: 'Venmo', date: '2026-12-01' }),
    entry({ side: 'catering', jobId: 'j', kind: 'expense', amount: 15000, method: 'Card', storeId: 's', date: '2026-12-20' }),
  ]
  it('is what came in minus what went out', () => {
    expect(totals(between(entries, ['2026-12-26', '2026-12-26']))).toMatchObject({ sold: 7000, spent: 3000, gain: 4000 })
  })
  it('counts only sales by payment method', () => {
    expect(salesByMethod(entries)).toEqual([['Venmo', 40000], ['Square', 5000], ['Cash', 2000]])
  })
  it('follows one job and what is still owed', () => {
    expect(jobMoney(job, entries)).toMatchObject({ sold: 40000, spent: 15000, gain: 25000, owed: 50000 })
    expect(jobMoney({ ...job, status: 'Cancelled' }, entries).owed).toBe(0)
  })
  it('sums a store across truck and catering', () => {
    expect(storeSpending('s', entries)).toEqual({ spent: 18000, visits: 2, last: '2026-12-26' })
  })
  it('lists open reminders up to a day', () => {
    expect(dueReminders([job], '2026-12-26').map((r) => r.reminder.id)).toEqual(['a'])
    expect(dueReminders([{ ...job, status: 'Cancelled' }], '2027-01-01')).toEqual([])
  })
})
