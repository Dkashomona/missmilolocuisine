import { expect, it } from 'vitest'
import { budget, cost, MONTHLY, MOST } from '../functions/budget.js'

const fake = () => {
  const kept: Record<string, { used: number }> = {}
  const get = async (r: { path: string }) => ({ get: () => kept[r.path]?.used })
  return {
    kept,
    doc: (path: string) => ({ path, get: () => get({ path }) }),
    runTransaction: (work: (t: unknown) => Promise<unknown>) => work({ get, set: (r: { path: string }, x: { used: number }) => { kept[r.path] = x } }),
  }
}

it('counts what a reading cost', () => {
  expect(cost({ promptTokenCount: 2000, candidatesTokenCount: 800, thoughtsTokenCount: 200 })).toBe(10_500)
  expect(cost(undefined)).toBe(0)
})

it('stops when the money of the month is used, and starts again the next month', async () => {
  const db = fake()
  let day = '2027-01-31T12:00:00Z'
  const money = budget(db, () => new Date(day))
  const settle = await money.take()
  expect(db.kept['readerUse/2027-01'].used).toBe(MOST)
  await settle?.(10_500)
  expect(db.kept['readerUse/2027-01'].used).toBe(10_500)
  db.kept['readerUse/2027-01'].used = MONTHLY - MOST + 1
  expect(await money.left()).toBe(false)
  expect(await money.take()).toBeUndefined()
  day = '2027-02-01T12:00:00Z'
  expect(await money.left()).toBe(true)
})
