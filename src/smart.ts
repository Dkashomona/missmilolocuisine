import type { Kind, Line, Method, Store } from './types'

/** What the reader answers. Nothing in it is trusted: `toFill` checks every part. */
export type Answer = Partial<Record<'heard' | 'amount' | 'tax' | 'day' | 'store' | 'method' | 'what' | 'job' | 'truck' | 'note' | 'items', unknown>>
export interface Question { from: 'photo' | 'voice'; type: string; data: string; kind: 'sale' | 'expense'; today: string; methods: readonly string[]; stores: string[]; words: string[]; jobs: string[] }

export interface Fill {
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

/** Turns an answer into what the form can use. */
export function toFill(a: Answer, { today, stores, jobs, methods }: { today: string; stores: Store[]; jobs: { id: string; client: string }[]; methods: readonly Method[] }): Fill {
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
      const name = words((i as Line | null)?.name, 80)
      return name ? [{ name, amount: cents((i as Line).amount) ?? 0 }] : []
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

/** A file on this device as text, and its type. */
export async function asText(uri: string): Promise<{ data: string; type: string }> {
  const blob = await (await fetch(uri)).blob()
  const url = await new Promise<string>((done, fail) => {
    const r = new FileReader()
    r.onload = () => done(String(r.result))
    r.onerror = () => fail(r.error)
    r.readAsDataURL(blob)
  })
  const type = url.slice(5, url.indexOf(',')).split(';')[0]
  return { data: url.slice(url.indexOf(',') + 1), type: { 'video/webm': 'audio/webm', 'video/mp4': 'audio/mp4', 'audio/x-m4a': 'audio/m4a' }[type] ?? type }
}
