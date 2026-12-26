import { expect, it } from 'vitest'
import { exportCsv } from './export'
import { jobMoney, jobTax, totals, withTax } from './reports'
import type { Entry, Job } from './types'

const job: Job = { id: 'j', client: 'Zoé, Ada', date: '2026-12-29', guests: 1, prepMinutes: 0, price: 10000, taxRate: 600, status: 'Booked', reminders: [] }
const entry = (e: Partial<Entry>): Entry => ({ id: 'x', kind: 'sale', side: 'catering', date: '2026-12-20', amount: 5300, method: 'Venmo', createdAt: 0, ...e })

it('writes sales and expenses as tables that Excel can open', () => {
  const list = [entry({ jobId: 'j', note: 'said "yes"' }), entry({ side: 'truck', date: '2026-12-01', amount: 1250, note: '=1+1' }), entry({ kind: 'expense', side: 'truck', amount: 999, storeId: 's', category: 'Food', photo: 'p' })]
  const stores = [{ id: 's', name: 'Market', active: true }]
  expect(exportCsv('sale', list, stores, [job]).split('\r\n')).toEqual([
    '\uFEFFDate,For,Paid with,Catering job,Note,Amount,Sales tax in it',
    "2026-12-01,Food truck,Venmo,,'=1+1,12.50,0.00",
    '2026-12-20,Catering,Venmo,"Zoé, Ada","said ""yes""",53.00,3.00',
    '',
  ])
  expect(exportCsv('expense', list, stores, [job])).toContain('2026-12-20,Food truck,Food,Market,Venmo,,,Yes,9.99\r\n')
})
it('adds tax on top of the price, and finds it inside the payments', () => {
  expect(jobTax(job)).toBe(600)
  expect(jobTax({ ...job, taxRate: undefined })).toBe(0)
  expect(jobTax({ price: 3333, taxRate: 625 })).toBe(208)
  expect(jobMoney(job, [entry({ jobId: 'j' })])).toMatchObject({ total: 10600, owed: 5300 })
  const list = withTax([entry({ jobId: 'j' }), entry({ jobId: 'j', kind: 'expense', amount: 1000 }), entry({ amount: 200, tax: 99 })], [job])
  expect(totals(list)).toEqual({ sold: 5500, spent: 1000, tax: 300, gain: 4200 })
})
