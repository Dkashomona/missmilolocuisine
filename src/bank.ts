import { totals, type Totals } from './reports'
import { PLACES, type Check, type Entry, type Move, type Place } from './types'

export const checkTotal = (c: Check) => (Object.keys(PLACES) as Place[]).reduce((sum, p) => sum + c[p], 0)
export const newestCheck = (a: Check, b: Check) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt

export interface Comparison {
  latest: Check
  /** The count this starts from. Without one, everything recorded counts and the start is $0. */
  opening?: Check
  /** Every count it could start from, newest first. */
  openings: Check[]
  entries: Entry[]
  made: Totals
  /** The moves that count between the two days. */
  moves: Move[]
  moved: [string, number][]
  expected: number
  found: number
  /** Money that should be there and is not. Below zero there is more than recorded. */
  missing: number
}

/** Counts from the opening check, without its own day, through the day of the latest check. */
export function compareMoney(entries: Entry[], moves: Move[], checks: Check[], openingId?: string): Comparison | null {
  const [latest, ...older] = [...checks].sort(newestCheck)
  if (!latest) return null
  const fresh = [latest, ...older].find((c) => c.fresh)
  // A count on the day of the fresh start replaces it, because sales are kept by day and not by hour.
  const sameDay = fresh?.date === latest.date
  const first = older.find((c) => c.date === fresh?.date)
  const openings = older.filter((c) => c.date < latest.date && (!fresh || c.date > fresh.date || c === first))
  const opening = sameDay ? latest : openings.find((c) => c.id === openingId) ?? openings.at(-1)
  const inside = (x: { date: string }) => x.date <= latest.date && (!opening || x.date > opening.date)
  const used = entries.filter(inside)
  const made = totals(used)
  const counted = moves.filter(inside)
  const sums = new Map<string, number>()
  for (const m of counted) sums.set(m.reason, (sums.get(m.reason) ?? 0) + (m.dir === 'in' ? m.amount : -m.amount))
  const moved = [...sums]
  const expected = (opening ? checkTotal(opening) : 0) + made.gain + made.tax + moved.reduce((sum, [, n]) => sum + n, 0)
  const found = checkTotal(latest)
  return { latest, opening, openings: sameDay ? [] : openings, entries: used, made, moves: counted, moved, expected, found, missing: expected - found }
}
