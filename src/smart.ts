import { quantity } from './items'
import type { Kind, Line, Method, Store } from './types'

/** What the reader answers. Nothing in it is trusted: `toFill` checks every part. */
export type Answer = Partial<Record<'heard' | 'amount' | 'tax' | 'day' | 'store' | 'method' | 'what' | 'job' | 'truck' | 'note' | 'items' | 'sale' | 'more', unknown>>
export interface Question { from: 'photo' | 'voice'; type: string; data: string; kind: Kind | 'either'; today: string; methods: readonly string[]; stores: string[]; words: string[]; jobs: string[]; /** Everyday names of items, so the same thing keeps one name. */ items: string[] }

export interface Fill {
  /** Missing when the reader did not say. */
  kind?: Kind
  heard?: string
  amount?: number
  tax?: number
  date?: string
  storeId?: string
  storeName?: string
  method?: Method
  what?: string
  /** The id of a job, or "truck". */
  target?: string
  note?: string
  items: Line[]
}

const words = (x: unknown, most: number) => (typeof x === 'string' && x.trim() && !/^(null|none|unknown)$/i.test(x.trim()) ? x.replace(/\s+/g, ' ').trim().slice(0, most) : undefined)
const cents = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 1_000_000 ? Math.round(x * 100) : undefined)
const plain = (x: string) => x.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
/** "Sams Club" and "Sam's Club" are one store. */
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase() || (plain(a) !== '' && plain(a) === plain(b))

interface Known { today: string; stores: Store[]; jobs: { id: string; client: string }[]; methods: readonly Method[] }
/** One recording can tell about several stores. */
export const toFills = (a: Answer, known: Known): Fill[] => {
  const more = (Array.isArray(a.more) ? a.more : []).slice(0, 20).flatMap((x) => (x && typeof x === 'object' ? [toFill(x as Answer, known)] : []))
  return [toFill(a, known), ...more.filter((f) => f.amount || f.storeId || f.storeName)]
}

/** Turns an answer into what the form can use. */
export function toFill(a: Answer, { today, stores, jobs, methods }: Known): Fill {
  const day = words(a.day, 10)
  const real = day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T12:00:00Z`)) && new Date(`${day}T12:00:00Z`).toISOString().startsWith(day)
  // A day that is still to come or years ago was read wrong.
  const near = real && day <= today && day >= `${Number(today.slice(0, 4)) - 2}${today.slice(4)}`
  const place = words(a.store, 60)
  const known = place && stores.find((s) => plain(s.name) === plain(place))
  const paid = words(a.method, 20)
  const job = words(a.job, 80)
  const said = job && jobs.filter((j) => plain(j.client) === plain(job))
  return {
    kind: typeof a.sale === 'boolean' ? (a.sale ? 'sale' : 'expense') : undefined,
    heard: words(a.heard, 600),
    amount: cents(a.amount),
    tax: cents(a.tax),
    date: near ? day : undefined,
    storeId: known ? known.id : undefined,
    storeName: known ? undefined : place,
    method: paid ? methods.find((m) => plain(m) === plain(paid)) : undefined,
    what: words(a.what, 40),
    // Two jobs with one name: the person picks.
    target: said && said.length === 1 ? said[0].id : a.truck === true ? 'truck' : undefined,
    note: words(a.note, 200),
    items: (Array.isArray(a.items) ? a.items : []).slice(0, 150).flatMap((i): Line[] => {
      const raw = i as Record<string, unknown> | null
      const name = words(raw?.name, 80)
      if (!name) return []
      const plain = words(raw!.plain, 40)
      const size = (x: unknown) => (typeof x === 'number' && x > 0 && x < 100_000 ? x : undefined)
      const line = { name, amount: cents(raw!.amount) ?? 0 }
      return [plain ? { ...line, plain, ...quantity(size(raw!.count) ?? 1, size(raw!.size), words(raw!.unit, 8)) } : line]
    }),
  }
}

const SOLD = /\b(sold|sell|sales?|received|got paid|paid (us|me)|(they|he|she|customers?|clients?) paid|collected|earned|made|took in|doordash|square)\b/i
const SPENT = /\b(spent|spend|bought|buy|purchased?|expenses?|cost|(i|we) paid|paid (for|at|to))\b/i
/** Money in or money out, from the words that were said. The person can still change it before saving. */
export function saidKind(heard = ''): Kind {
  const sold = heard.search(SOLD)
  const spent = heard.search(SPENT)
  return sold >= 0 && (spent < 0 || sold < spent) ? 'sale' : 'expense'
}
