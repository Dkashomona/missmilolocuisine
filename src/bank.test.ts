import { describe, expect, it } from 'vitest'
import { compareMoney, moneyNow } from './bank'
import { lastUnits, unitName, unitRange } from './dates'
import { coverText, emailLink, packagePrice, whatsappLink } from './messages'
import type { Check, Entry, Job, Move } from './types'

const check = (id: string, date: string, bank: number, cash = 0): Check => ({ id, date, bank, cash, cashApp: 0, venmo: 0, waiting: 0, createdAt: 1 })
const entry = (e: Partial<Entry>): Entry => ({ id: 'x', kind: 'sale', side: 'truck', date: '2026-12-20', amount: 1000, method: 'Cash', createdAt: 0, ...e })
const move = (m: Partial<Move>): Move => ({ id: 'm', dir: 'out', date: '2026-12-20', amount: 500, reason: 'App fees', createdAt: 0, ...m })

describe('bank check', () => {
  const entries = [
    entry({ amount: 99999, date: '2026-12-01' }), // already inside the first count
    entry({ amount: 50000 }),
    entry({ kind: 'expense', amount: 20000 }),
    entry({ amount: 7777, date: '2026-12-27' }), // after the last count
  ]
  const checks = [check('b', '2026-12-26', 110000, 5000), check('a', '2026-12-01', 100000)]
  it('finds what is missing after what is explained', () => {
    const c = compareMoney(entries, [move({}), move({ amount: 1000, reason: 'Taken for home' }), move({ dir: 'in', amount: 2000, reason: 'Loan received' })], checks)!
    expect(c.made).toEqual({ sold: 50000, spent: 20000, tax: 0, gain: 30000 })
    expect(c.expected).toBe(100000 + 30000 - 500 - 1000 + 2000)
    expect(c.found).toBe(115000)
    expect(c.missing).toBe(15500)
  })
  it('expects the collected tax to be there, though it is not a gain', () => {
    const c = compareMoney([entry({ amount: 10600, tax: 600 })], [], [check('b', '2026-12-26', 10600)])!
    expect([c.made.gain, c.expected, c.missing]).toEqual([10000, 10600, 0])
  })
  it('starts from zero with one count, and needs at least one', () => {
    expect(compareMoney(entries, [], [checks[0]])!.expected).toBe(99999 + 30000)
    expect(compareMoney(entries, [], [])).toBeNull()
  })
  it('can start from a later count', () => {
    const c = compareMoney(entries, [], [...checks, check('mid', '2026-12-22', 100000)], 'mid')!
    expect([c.made.gain, c.missing]).toEqual([0, -15000])
  })
  it('says where the money is now', () => {
    const gift = move({ dir: 'in', amount: 15000, reason: 'Gift', place: 'venmo', date: '2026-12-27' })
    // Without a count, only what was typed in is known.
    expect(moneyNow([], [gift], [], '2026-12-27')).toMatchObject({ changed: true, now: { bank: 0, cash: 0, venmo: 15000 } })
    const spent = entry({ kind: 'expense', method: 'Card', amount: 1000, date: '2026-12-27' })
    expect(moneyNow([...entries, spent], [gift, move({ date: '2026-12-27' })], checks, '2026-12-27').now).toEqual({ bank: 109000, cash: 12777, cashApp: 0, venmo: 15000, waiting: -500 })
    // What is in the count already, and what is still to come, is left out.
    expect(moneyNow(entries, [move({ dir: 'in' })], checks, '2026-12-26')).toMatchObject({ changed: false, now: { bank: 110000, cash: 5000 } })
  })
  it('starts again from a cleared count', () => {
    const cleared = [{ ...checks[0], fresh: true }, checks[1]]
    expect(compareMoney(entries, [], cleared)!.missing).toBe(0)
    // Counted again on the same day: still nothing to compare.
    expect(compareMoney(entries, [], [...cleared, { ...check('b2', '2026-12-26', 1), createdAt: 2 }])!.missing).toBe(0)
    // The next day only what came after counts, and older counts cannot be picked.
    const next = compareMoney(entries, [], [...cleared, check('c', '2026-12-27', 120000)], 'a')!
    expect([next.opening?.id, next.openings.length, next.expected, next.missing]).toEqual(['b', 1, 115000 + 7777, 2777])
  })
})

describe('report periods', () => {
  it('cuts quarters and years', () => {
    expect(unitRange('3 months', '2026-05-10')).toEqual(['2026-04-01', '2026-06-30'])
    expect(unitRange('Year', '2028-02-29')).toEqual(['2028-01-01', '2028-12-31'])
  })
  it('goes back over a new year, in order', () => {
    expect(lastUnits('Month', '2027-01-31', 3)).toEqual([['2026-11-01', '2026-11-30'], ['2026-12-01', '2026-12-31'], ['2027-01-01', '2027-01-31']])
    expect(lastUnits('Day', '2027-01-01', 2, 1)).toEqual([['2026-12-30', '2026-12-30'], ['2026-12-31', '2026-12-31']])
    expect(unitName('Week', ['2026-12-27', '2027-01-02'])).toBe('Dec 27 to Jan 2, 2027')
  })
})

describe('messages to customers', () => {
  const job: Job = {
    id: 'j', client: 'Ada', date: '2026-12-29', time: '16:00', guests: 40, prepMinutes: 0, price: 80000, status: 'Booked', reminders: [],
    packageName: 'Feast', includes: 'Pondu\nRice',
  }
  const paid = [entry({ jobId: 'j', side: 'catering', amount: 30000, method: 'Venmo' }), entry({ jobId: 'j', side: 'catering', kind: 'expense', amount: 999 })]
  it('says what is left to pay', () => {
    expect(coverText('Quote', job, [])).toContain('Hello Ada,\n\nHere is your quote from Miss Milolo Cuisine for Tue, Dec 29, 2026. The price is $800.00.')
    expect(coverText('Invoice', job, paid)).toContain('$500.00 is left to pay.')
    expect(coverText('Receipt', job, paid)).toContain('We received $300.00. $500.00 is left to pay.')
    expect(coverText('Receipt', { ...job, price: 30000 }, paid)).toContain('It is fully paid.')
  })
  it('makes links that open the right person', () => {
    expect(whatsappLink('(859) 555-0142', 'a & b')).toBe('https://wa.me/18595550142?text=a%20%26%20b')
    expect(whatsappLink('+243 81 555 0142', 'x')).toBe('https://wa.me/243815550142?text=x')
    expect(emailLink('a@b.co', 'Hi you', 'one\ntwo')).toBe('mailto:a@b.co?subject=Hi%20you&body=one%0D%0Atwo')
  })
  it('prices a package by guest or by event', () => {
    const p = { id: 'p', name: 'F', price: 2000, active: true }
    expect([packagePrice({ ...p, per: 'guest' }, 30), packagePrice({ ...p, per: 'event' }, 30)]).toEqual([60000, 2000])
  })
})
