import { addDays, toDay } from '../dates'
import type { Business, Check, CollectionName, Collections, DayOff, Entry, Job, Move, Package, Store } from '../types'
import type { Backend, Member, Person, Rows, Team } from './backend'

function sampleRows(): Rows {
  const today = toDay(new Date())
  const day = (n: number) => addDays(today, n)
  const stores: Store[] = [
    { id: 's1', name: 'Family market', place: 'Sample store', active: true },
    { id: 's2', name: 'Wholesale club', place: 'Sample store', active: true },
    { id: 's3', name: 'African grocery', place: 'Sample store', active: true },
  ]
  const jobs: Job[] = [
    {
      id: 'j1', client: 'Wedding, Sarah and Paul', phone: '(859) 555-0142', email: 'sarah@example.com', date: day(3), time: '16:00',
      place: 'Garden hall', guests: 120, prepMinutes: 420, price: 240000, taxRate: 600, status: 'Booked',
      packageId: 'p1', packageName: 'Family feast', includes: 'Pondu\nFumbwa\nGrilled goat\nGrilled chicken\nRice\nFried plantains\nOne drink each',
      requests: 'Pondu, fumbwa, grilled goat, fried plantains. 15 vegetarian plates. No peanuts.',
      reminders: [
        { id: 'r1', text: 'Buy goat and plantains', date: day(0), done: false },
        { id: 'r2', text: 'Call to confirm guest count', date: day(1), done: false },
      ],
    },
    {
      id: 'j2', client: 'Church lunch', phone: '(859) 555-0178', date: day(10), time: '12:30', guests: 60,
      prepMinutes: 240, price: 90000, status: 'Asking', requests: 'Rice, chicken, beans. Two trays of samosas.', reminders: [],
    },
    {
      id: 'j3', client: 'Birthday, Mama Annie', date: day(-6), time: '18:00', guests: 45, prepMinutes: 210,
      price: 78000, status: 'Done', requests: 'Madesu, fish, fufu.', reminders: [],
    },
  ]
  let n = 0
  const e = (x: Omit<Entry, 'id' | 'createdAt'>): Entry => ({ ...x, id: `e${++n}`, createdAt: n })
  const truck = (d: number, method: Entry['method'], amount: number) =>
    e({ kind: 'sale', side: 'truck', date: day(d), method, amount })
  /** What was on a receipt. The prices go up a little, and one store costs less. */
  const food = (ago: number, part: number): Entry['items'] => {
    const cost = (n: number) => Math.round((n * part * (100 - ago)) / 10_000)
    return [
      { name: 'RICE JASMINE 20LB', plain: 'Rice', qty: 40, unit: 'lb', amount: cost(4600) }, { name: 'CHICKEN LEG QTR', plain: 'Chicken legs', qty: 40, unit: 'lb', amount: cost(5200) },
      { name: 'PALM OIL 1GAL', plain: 'Palm oil', qty: 1, unit: 'gal', amount: cost(2400) }, { name: 'PLANTAINS', plain: 'Plantains', qty: 20, unit: 'each', amount: cost(1300) },
    ]
  }
  // Older weeks, so the reports have something to compare.
  const older = Array.from({ length: 24 }, (_, i) => {
    const ago = -9 - i * 7
    const swing = [0, 9, 4, 14, 7, 2][i % 6] * 2500 - i * 900
    return [
      truck(ago, 'Square', 74000 + swing), truck(ago, 'Cash', 21500 + swing / 5), truck(ago - 1, 'DoorDash', 31000 - swing / 4),
      e({ kind: 'expense', side: 'truck', date: day(ago), method: 'Card', storeId: 's1', category: 'Food', amount: 43000 + swing / 3, items: food(i, 100) }),
      e({ kind: 'expense', side: 'truck', date: day(ago - 1), method: 'Card', category: 'Gas', amount: 6100 }),
      ...(i % 3 ? [] : [
        e({ kind: 'sale', side: 'catering', date: day(ago - 2), method: 'Venmo', amount: 65000 + swing }),
        e({ kind: 'expense', side: 'catering', date: day(ago - 3), method: 'Card', storeId: 's2', category: 'Food', amount: 24500, items: food(i, 85) }),
      ]),
    ].map((x) => ({ ...x, amount: Math.round(x.amount) }))
  }).flat()
  const entries: Entry[] = [
    ...older,
    e({ kind: 'sale', side: 'catering', jobId: 'j3', date: day(-6), method: 'Venmo', amount: 78000 }),
    e({ kind: 'expense', side: 'catering', jobId: 'j3', date: day(-7), method: 'Card', storeId: 's2', category: 'Food', amount: 21460 }),
    e({ kind: 'sale', side: 'catering', jobId: 'j1', date: day(-2), method: 'Cash App', amount: 100000, note: 'Deposit' }),
    e({ kind: 'expense', side: 'catering', jobId: 'j1', date: day(-1), method: 'Card', storeId: 's3', category: 'Food', amount: 18635, items: [{ name: 'PALM OIL 1GAL', plain: 'Palm oil', qty: 1, unit: 'gal', amount: 2150 }, { name: 'Cassava leaves', amount: 3800 }, { name: 'Fumbwa', amount: 2600 }] }),
    truck(-3, 'Square', 41250), truck(-3, 'Cash', 12600), truck(-2, 'DoorDash', 18875), truck(-2, 'Square', 38400),
    truck(-1, 'Square', 44720), truck(-1, 'Cash', 9800),
    e({ kind: 'expense', side: 'truck', date: day(-1), method: 'Card', category: 'Gas', amount: 6240 }),
    e({ kind: 'expense', side: 'truck', date: day(0), method: 'Card', storeId: 's1', category: 'Food', amount: 13218 }),
    truck(0, 'DoorDash', 9650), truck(0, 'Square', 27300), truck(0, 'Cash', 8400),
  ]
  const packages: Package[] = [
    { id: 'p1', name: 'Family feast', price: 2000, per: 'guest', minGuests: 30, active: true, includes: 'Pondu\nGrilled chicken\nRice\nFried plantains\nOne drink each' },
    { id: 'p2', name: 'Samosa trays', price: 18000, per: 'event', active: true, includes: '3 trays of samosas\nHot sauce' },
  ]
  const checks: Check[] = [
    { id: 'c1', date: day(-8), bank: 150000, cash: 10000, cashApp: 0, venmo: 0, waiting: 0, createdAt: 1 },
    { id: 'c2', date: day(0), bank: 235000, cash: 24000, cashApp: 100000, venmo: 78000, waiting: 28525, createdAt: 2 },
  ]
  const moves: Move[] = [
    { id: 'm1', dir: 'out', date: day(-2), amount: 5300, reason: 'App fees', note: 'Square', createdAt: 1 },
    { id: 'm2', dir: 'out', date: day(-1), amount: 10000, reason: 'Taken for home', place: 'cash', createdAt: 2 },
  ]
  const business: Business[] = [{ id: 'main', phone: '(859) 555-0100', email: 'hello@example.com', address: 'Lexington, Kentucky', howToPay: 'Cash App: $sample\nVenmo: @sample\nCash or card on the day', taxRate: 600, terms: 'Sample note. Write your own, for example about the deposit.' }]
  const daysOff: DayOff[] = [{ id: day(6), note: 'Food truck at the market' }]
  return { stores, jobs, entries, daysOff, business, packages, checks, moves, reasons: [] }
}

function sampleTeam(): Team {
  let members: Member[] = [
    { email: 'milolo@example.com', name: 'Milolo', role: 'admin' },
    { email: 'cook@example.com', name: 'Sample cook', role: 'staff' },
  ]
  let asking: Person[] = [{ email: 'helper@example.com', name: 'Sample helper' }]
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((f) => f())
  return {
    watch(next) {
      const f = () => next({ members, asking })
      listeners.add(f)
      f()
      return () => listeners.delete(f)
    },
    async set(member) {
      members = [...members.filter((m) => m.email !== member.email), member]
      asking = asking.filter((p) => p.email !== member.email)
      tell()
    },
    async remove(email) {
      members = members.filter((m) => m.email !== email)
      tell()
    },
    async decline(email) {
      asking = asking.filter((p) => p.email !== email)
      tell()
    },
  }
}

/** Runs the whole app in memory. Used until Firebase is set up, and for the preview. */
export function sampleBackend(): Backend {
  const rows = sampleRows()
  const photos = new Map<string, string>()
  const listeners = new Map<CollectionName, Set<() => void>>()
  const tell = (name: CollectionName) => listeners.get(name)?.forEach((f) => f())
  return {
    sample: true,
    role: 'admin',
    name: 'Milolo',
    email: 'milolo@example.com',
    team: sampleTeam(),
    watch<K extends CollectionName>(name: K, next: (r: Collections[K][]) => void) {
      const f = () => next([...(rows[name] as Collections[K][])])
      if (!listeners.has(name)) listeners.set(name, new Set())
      listeners.get(name)!.add(f)
      f()
      return () => listeners.get(name)!.delete(f)
    },
    async put(name, row) {
      const list = rows[name] as { id: string }[]
      const at = list.findIndex((r) => r.id === row.id)
      if (at < 0) list.push(row)
      else list[at] = row
      tell(name)
    },
    async remove(name, id) {
      const list = rows[name] as { id: string }[]
      const at = list.findIndex((r) => r.id === id)
      if (at >= 0) list.splice(at, 1)
      tell(name)
    },
    async removeJob(job, money) {
      for (const e of money) this.remove('entries', e.id)
      this.remove('jobs', job.id)
    },
    async putJob(job, money) {
      this.put('jobs', job)
      for (const e of money) this.put('entries', e)
    },
    async putSeveral(entries, stores) {
      for (const x of stores) this.put('stores', x)
      for (const e of entries) this.put('entries', e)
    },
    async removeSeveral(entries) {
      for (const e of entries) this.remove('entries', e.id)
    },
    reader: {
      ready: async () => true,
      async read({ from, kind, today }) {
        await new Promise((done) => setTimeout(done, 1500))
        const heard = 'This is a sample answer. The real app writes what you said here.'
        if (kind === 'either') {
          return {
            heard, sale: false, amount: 45.3, day: today, store: 'Family market', method: 'Cash', what: 'Food',
            items: [{ name: 'Rice, 20 lb', plain: 'Rice', count: 1, size: 20, unit: 'lb', amount: 21.99 }, { name: 'Palm oil', plain: 'Palm oil', count: 1, amount: 23.31 }],
            more: [{ sale: false, amount: 30, day: today, store: 'Corner market', what: 'Food', items: [{ name: 'Chicken legs, 10 lb', plain: 'Chicken legs', count: 1, size: 10, unit: 'lb', amount: 30 }] }],
          }
        }
        if (kind === 'sale') return { heard, amount: 250, day: today, method: 'Cash' }
        return {
          heard: from === 'voice' ? heard : undefined, amount: 45.3, tax: 2.31, day: today, store: 'Family market', method: 'Cash', what: 'Food',
          items: [{ name: 'Sample rice, 20 lb', amount: 21.99 }, { name: 'Sample chicken', amount: 14.5 }, { name: 'Sample oil', amount: 6.5 }],
        }
      },
    },
    async savePhoto(id, picture) {
      photos.set(id, picture)
      return id
    },
    async photoUrl(path) {
      return photos.get(path) ?? ''
    },
    async removePhoto(path) {
      photos.delete(path)
    },
  }
}
