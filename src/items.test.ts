import { expect, it, vi } from 'vitest'
import { bought, itemKey, itemReport, itemsCsv, quantity, storeReport, tips } from './items'
import { entriesOf } from './several'
import { toFills } from './smart'
import { dollars } from './money'
import type { Entry, Line } from './types'

// The phone's own random ids do not run in this test.
vi.mock('expo-crypto', () => ({ getRandomBytes: (n: number) => crypto.getRandomValues(new Uint8Array(n)) }))

const buy = (id: string, date: string, storeId: string | undefined, items: Line[], amount = items.reduce((n, l) => n + l.amount, 0)): Entry =>
  ({ id, kind: 'expense', side: 'truck', date, amount, method: 'Card', storeId, items, createdAt: 1 })
const list = [
  buy('1', '2026-12-01', 'w', [{ name: 'GV RICE 20LB', plain: 'Rice', qty: 20, unit: 'lb', amount: 2000 }, { name: 'Eggs', amount: 400 }], 2600),
  buy('2', '2026-12-10', 'k', [{ name: 'rice, 10 lb', amount: 800 }]),
  buy('3', '2026-12-20', 'w', [{ name: 'Rice', plain: 'rice', qty: 40, unit: 'lb', amount: 4800 }]),
  buy('4', '2026-12-21', undefined, [], 700),
]
const name = (id: string) => ({ w: 'Walmart', k: 'Kroger' })[id] ?? 'No store'

it('gives one item one key', () => {
  expect(itemKey('Tomatoes, 5 lb')).toBe(itemKey('TOMATO'))
  expect(itemKey('Rice 20LB')).toBe('rice')
  expect(itemKey('Chicken legs')).toBe('chicken leg')
  expect(itemKey('Swiss')).toBe('swiss')
  expect(itemKey('7UP 2 L')).toBe('up')
  expect(itemKey('123')).toBe('123')
})
it('counts sizes the same way at every store', () => {
  expect(quantity(2, 20, 'lb')).toEqual({ qty: 40, unit: 'lb' })
  expect(quantity(4, 8, 'oz')).toEqual({ qty: 2, unit: 'lb' })
  expect(quantity(3)).toEqual({ qty: 3, unit: 'each' })
})
it('compares the stores for each item', () => {
  const [rice, eggs] = itemReport(bought(list))
  expect(rice).toMatchObject({ name: 'Rice', spent: 7600, times: 3, unit: 'lb', qty: 70 })
  expect(rice.cheapest).toMatchObject({ storeId: 'k', price: 80 })
  expect(rice.stores.find((x) => x.storeId === 'w')).toMatchObject({ price: 120, was: 100, times: 2 })
  // 60 lb at Walmart cost 68.00. At 80 cents they cost 48.00.
  expect(rice.over).toBe(2000)
  expect(eggs.cheapest).toBeUndefined()
  expect(tips([rice, eggs], name, dollars).map((t) => t.text)).toEqual([
    'Rice: lower at Kroger, $0.80 a lb. At Walmart it is $1.20.', 'Rice went up at Walmart: $1.20 a lb, before $1.00.',
  ])
})
it('adds up every store, with what has no items', () => {
  const all = bought(list)
  const stores = storeReport(list, all)
  expect(stores.map((x) => [x.storeId, x.spent, x.rest])).toEqual([['w', 7400, 200], ['k', 800, 0], ['', 700, 700]])
  expect(stores.reduce((n, x) => n + x.spent, 0)).toBe(list.reduce((n, e) => n + e.amount, 0))
})
it('joins two items under one name', () => {
  expect(itemReport(bought(list, { egg: 'Rice' }))).toHaveLength(1)
})
it('writes the items for Excel', () => {
  expect(itemsCsv(bought(list), [{ id: 'k', name: 'Kroger', active: true }])).toContain('2026-12-10,Kroger,Rice,"rice, 10 lb",10,lb,8.00\r\n')
})
it('splits one recording by store', () => {
  const today = '2026-12-27'
  const stores = [{ id: 'w', name: 'Walmart', active: true }]
  const fills = toFills({ sale: false, amount: 45, store: 'walmart', items: [{ name: 'Rice', plain: 'Rice', count: 2, size: 20, unit: 'lb', amount: 45 }], more: [
    { sale: false, amount: 30, store: 'Kroger', method: 'Cash', items: [] }, { sale: false, amount: 5, store: 'KROGER' }, { sale: true, amount: 200, method: 'Square' }, { amount: null }, { amount: null, store: 'Aldi' }, 'x',
  ] }, { today, stores, jobs: [], methods: ['Card', 'Cash', 'Square'] })
  expect(fills).toHaveLength(5)
  expect(fills[4]).toMatchObject({ storeName: 'Aldi', amount: undefined })
  const all = fills.slice(0, 4).map((f) => ({ ...f, kind: f.kind! }))
  const done = entriesOf({ fills: all, side: 'truck' }, stores, true, today)
  expect(done.stores.map((x) => x.name)).toEqual(['Kroger'])
  expect(done.entries.map((e) => [e.kind, e.amount, e.method, e.storeId === 'w' ? 'w' : e.storeId === done.stores[0].id])).toEqual([['expense', 4500, 'Card', 'w'], ['expense', 3000, 'Cash', true], ['expense', 500, 'Card', true], ['sale', 20000, 'Square', false]])
  expect(done.entries[0].items).toEqual([{ name: 'Rice', plain: 'Rice', qty: 40, unit: 'lb', amount: 4500 }])
  // Someone who is not the admin cannot add a store.
  expect(entriesOf({ fills: all, side: 'truck' }, stores, false, today)).toMatchObject({ stores: [], entries: [{}, { note: 'Kroger' }, {}, {}] })
})
