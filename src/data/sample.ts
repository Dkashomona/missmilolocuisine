import { addDays, toDay } from '../dates'
import type { CollectionName, Collections, Entry, Job, Store } from '../types'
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
      id: 'j1', client: 'Wedding, Sarah and Paul', phone: '(859) 555-0142', date: day(3), time: '16:00',
      place: 'Garden hall', guests: 120, prepMinutes: 420, price: 240000, status: 'Booked',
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
  const entries: Entry[] = [
    e({ kind: 'sale', side: 'catering', jobId: 'j3', date: day(-6), method: 'Venmo', amount: 78000 }),
    e({ kind: 'expense', side: 'catering', jobId: 'j3', date: day(-7), method: 'Card', storeId: 's2', category: 'Food', amount: 21460 }),
    e({ kind: 'sale', side: 'catering', jobId: 'j1', date: day(-2), method: 'Cash App', amount: 100000, note: 'Deposit' }),
    e({ kind: 'expense', side: 'catering', jobId: 'j1', date: day(-1), method: 'Card', storeId: 's3', category: 'Food', amount: 18635 }),
    truck(-3, 'Square', 41250), truck(-3, 'Cash', 12600), truck(-2, 'DoorDash', 18875), truck(-2, 'Square', 38400),
    truck(-1, 'Square', 44720), truck(-1, 'Cash', 9800),
    e({ kind: 'expense', side: 'truck', date: day(-1), method: 'Card', category: 'Gas', amount: 6240 }),
    e({ kind: 'expense', side: 'truck', date: day(0), method: 'Card', storeId: 's1', category: 'Food', amount: 13218 }),
    truck(0, 'DoorDash', 9650), truck(0, 'Square', 27300), truck(0, 'Cash', 8400),
  ]
  return { stores, jobs, entries }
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
    async savePhoto(id, picture) {
      photos.set(id, URL.createObjectURL(picture))
      return id
    },
    async photoUrl(path) {
      return photos.get(path) ?? ''
    },
    async removePhoto(path) {
      const url = photos.get(path)
      if (url) URL.revokeObjectURL(url)
      photos.delete(path)
    },
  }
}
