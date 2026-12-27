import { expect, it } from 'vitest'
import { parseReceipt } from './receipt'

const stores = [{ id: 'k', name: 'krogger', active: true }, { id: 'a', name: 'African grocery', active: true }, { id: 'x', name: 'IGA', active: true }]
const today = '2026-12-26'

it('reads a normal receipt', () => {
  const text = `KROGER\n123 Main St\n(859) 555-0142\nRICE 20LB   18.99 F\nPALM OIL   12.50 F\nSUBTOTAL   31.49\nTAX   1.89\nTOTAL   33.38\nVISA   33.38\nCHANGE   0.00\nTOTAL SAVINGS   4.00\n12/24/2026 14:22`
  expect(parseReceipt([text], stores, today)).toEqual({ amount: 3338, date: '2026-12-24', storeId: 'k', storeName: undefined })
})
it('copes with letters that were read wrong', () => {
  expect(parseReceipt(['AFRlCAN GROCERY\nT0TAL  1,2O4 .50'], stores, today)).toMatchObject({ amount: 120450, storeId: 'a' })
  expect(parseReceipt(['Amount Due\n$ 45,10\nDec 3, 2026'], stores, today)).toMatchObject({ amount: 4510, date: '2026-12-03' })
})
it('offers the name of a store that is not on the list', () => {
  expect(parseReceipt(['RESTAURANT DEPOT\nLexington KY 40505\nTotal 250.00'], stores, today)).toMatchObject({ storeId: undefined, storeName: 'Restaurant Depot' })
})
it('leaves out what it cannot trust', () => {
  expect(parseReceipt(['~~ 12 ..\nSubtotal 5.00\n13/45/2026\n01/02/2031\nItems total 3'], stores, today)).toEqual({ amount: undefined, date: undefined, storeId: undefined, storeName: undefined })
})
it('puts two readings of one receipt together', () => {
  expect(parseReceipt(['~W~ 3l\nTotal 197.45', 'RESTAURANT DEPOT\nTotal'], stores, today)).toMatchObject({ amount: 19745, storeName: 'Restaurant Depot' })
})
