import type { Entry, Line, Store, Unit } from './types'

/** What a size on a receipt is counted in, so 16 oz at one store is the same as 1 lb at another. */
const SIZES: Record<string, [Unit, number]> = {
  lb: ['lb', 1], lbs: ['lb', 1], pound: ['lb', 1], pounds: ['lb', 1], oz: ['lb', 1 / 16], ounce: ['lb', 1 / 16], ounces: ['lb', 1 / 16], kg: ['lb', 2.20462], g: ['lb', 0.00220462],
  gal: ['gal', 1], gallon: ['gal', 1], gallons: ['gal', 1], qt: ['gal', 1 / 4], quart: ['gal', 1 / 4], quarts: ['gal', 1 / 4], pt: ['gal', 1 / 8], 'fl oz': ['gal', 1 / 128], floz: ['gal', 1 / 128],
  l: ['gal', 0.264172], liter: ['gal', 0.264172], liters: ['gal', 0.264172], ml: ['gal', 0.000264172],
}
const SIZE = /(\d+(?:\.\d+)?)\s*-?\s*(fl oz|floz|pounds?|lbs?|ounces?|oz|kg|gallons?|gal|quarts?|qt|pt|liters?|ml|l|g)\b/i

/** How much was bought in all: 2 bags of 20 lb are 40 lb. Without a size it is only a number of pieces. */
export function quantity(count: number, size?: number, unit?: string): { qty: number; unit: Unit } {
  const known = unit && size && size > 0 ? SIZES[unit.toLowerCase()] : undefined
  return known ? { qty: count * size! * known[1], unit: known[0] } : { qty: count, unit: 'each' }
}
const measured = (l: Line): { qty: number; unit: Unit } => {
  if (l.qty && l.unit) return { qty: l.qty, unit: l.unit }
  const found = SIZE.exec(l.name)
  return found ? quantity(1, Number(found[1]), found[2]) : { qty: 1, unit: 'each' }
}

const flat = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
/** The same item keeps one key, however it was written: "Tomatoes, 5 lb" and "tomato". */
export const itemKey = (name: string) => {
  const words = flat(name).replace(new RegExp(SIZE.source, 'gi'), ' ').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean)
  const key = words.map((w) => (w.length > 3 ? w.replace(/(ss)$|oes$|s$/, (end, ss) => ss ?? (end === 'oes' ? 'o' : '')) : w)).join(' ')
  return key || flat(name).trim()
}
const tidy = (name: string) => {
  const text = name.replace(new RegExp(SIZE.source, 'gi'), '').replace(/[\s,.;-]+$/, '').replace(/\s+/g, ' ').trim() || name.trim()
  return text === text.toUpperCase() ? text.charAt(0) + text.slice(1).toLowerCase() : text.charAt(0).toUpperCase() + text.slice(1)
}

export interface Bought { key: string; name: string; line: Line; amount: number; qty: number; unit: Unit; entry: Entry; storeId: string }

/** Every item of every expense. `names` holds the names that the admin changed. */
export function bought(entries: Entry[], names: Record<string, string> = {}): Bought[] {
  return entries.filter((e) => e.kind === 'expense').flatMap((entry) => (entry.items ?? []).map((line) => {
    const own = itemKey(line.plain || line.name)
    const name = names[own] ?? tidy(line.plain || line.name)
    return { key: itemKey(name), name, line, amount: line.amount, ...measured(line), entry, storeId: entry.storeId ?? '' }
  }))
}

export interface StorePrice { storeId: string; spent: number; times: number; /** Cents for one unit, the last time. */ price?: number; /** The time before, at the same store. */ was?: number; date: string }
export interface Item { key: string; name: string; spent: number; times: number; unit: Unit; qty: number; list: Bought[]; stores: StorePrice[]; cheapest?: StorePrice; /** What the same amount would have saved at the cheapest store. */ over: number }

const later = (a: Bought, b: Bought) => b.entry.date.localeCompare(a.entry.date) || b.entry.createdAt - a.entry.createdAt
const group = <V>(list: V[], by: (v: V) => string) => {
  const map = new Map<string, V[]>()
  for (const v of list) map.set(by(v), [...(map.get(by(v)) ?? []), v])
  return map
}
const sum = (list: { amount: number }[]) => list.reduce((n, x) => n + x.amount, 0)

export function itemReport(all: Bought[]): Item[] {
  return [...group(all, (b) => b.key)].map(([key, unsorted]) => {
    const list = [...unsorted].sort(later)
    // Only the same kind of measure is compared: pounds with pounds.
    const unit = [...group(list, (b) => b.unit)].sort((a, b) => Number(a[0] === 'each') - Number(b[0] === 'each') || b[1].length - a[1].length)[0][0] as Unit
    const alike = list.filter((b) => b.unit === unit && b.amount > 0 && b.qty > 0)
    const stores = [...group(list, (b) => b.storeId)].map(([storeId, mine]): StorePrice => {
      const prices = mine.filter((b) => alike.includes(b))
      return { storeId, spent: sum(mine), times: mine.length, price: prices[0] && prices[0].amount / prices[0].qty, was: prices[1] && prices[1].amount / prices[1].qty, date: mine[0].entry.date }
    }).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || b.spent - a.spent)
    const named = stores.filter((x) => x.storeId && x.price)
    // Without a size, two prices may be for two different sizes, so no store is called the cheapest.
    const cheapest = unit !== 'each' && named.length > 1 ? named[0] : undefined
    const over = cheapest ? alike.filter((b) => b.storeId !== cheapest.storeId).reduce((n, b) => n + Math.max(0, b.amount - b.qty * cheapest.price!), 0) : 0
    return { key, name: list[0].name, spent: sum(list), times: list.length, unit, qty: alike.reduce((n, b) => n + b.qty, 0), list, stores, cheapest, over: Math.round(over) }
  }).sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name))
}

export interface StoreItems { storeId: string; spent: number; visits: number; last: string; items: Item[]; /** Tax, and receipts that were saved without their items. */ rest: number }

export function storeReport(entries: Entry[], all: Bought[]): StoreItems[] {
  return [...group(entries.filter((e) => e.kind === 'expense'), (e) => e.storeId ?? '')].map(([storeId, mine]) => {
    const spent = sum(mine)
    const items = itemReport(all.filter((b) => b.storeId === storeId))
    return { storeId, spent, visits: mine.length, last: mine.reduce((max, e) => (e.date > max ? e.date : max), ''), items, rest: spent - items.reduce((n, i) => n + i.spent, 0) }
  }).sort((a, b) => b.spent - a.spent)
}

export const EACH: Record<Unit, string> = { lb: 'a lb', gal: 'a gallon', each: 'each' }
export const howMuch = (qty: number, unit: Unit) => `${Number(qty.toFixed(qty < 10 ? 2 : 1))} ${unit === 'each' ? (qty === 1 ? 'piece' : 'pieces') : unit}`

export interface Tip { key: string; kind: 'cheaper' | 'up' | 'down'; text: string }
const CHANGED = 0.05

/** The few things worth knowing, most money first. */
export function tips(items: Item[], storeName: (id: string) => string, money: (cents: number) => string): Tip[] {
  const found = items.flatMap((item): (Tip & { worth: number })[] => {
    const list: (Tip & { worth: number })[] = []
    const { cheapest } = item
    const next = cheapest && item.stores.filter((x) => x.storeId && x.price && x !== cheapest).at(-1)
    if (cheapest && next && next.price! > cheapest.price! * (1 + CHANGED)) {
      list.push({ key: item.key, kind: 'cheaper', worth: item.over + 1, text: `${item.name}: lower at ${storeName(cheapest.storeId)}, ${money(cheapest.price!)} ${EACH[item.unit]}. At ${storeName(next.storeId)} it is ${money(next.price!)}.` })
    }
    if (item.unit !== 'each') for (const x of item.stores) {
      if (!x.price || !x.was || !x.storeId || Math.abs(x.price / x.was - 1) < CHANGED) continue
      const up = x.price > x.was
      list.push({ key: item.key, kind: up ? 'up' : 'down', worth: up ? (x.price / x.was - 1) * x.spent : 0, text: `${item.name} went ${up ? 'up' : 'down'} at ${storeName(x.storeId)}: ${money(x.price)} ${EACH[item.unit]}, before ${money(x.was)}.` })
    }
    return list
  })
  return found.sort((a, b) => b.worth - a.worth).slice(0, 5).map(({ key, kind, text }) => ({ key, kind, text }))
}

const cell = (value: string) => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}
/** Every item on its own line, for Excel or Google Sheets, oldest first. */
export function itemsCsv(all: Bought[], stores: Store[]) {
  const store = new Map(stores.map((x) => [x.id, x.name]))
  const rows = [...all].sort(later).reverse().map((b) => [b.entry.date, store.get(b.storeId) ?? '', b.name, b.line.name, String(Number(b.qty.toFixed(3))), b.unit, (b.amount / 100).toFixed(2)])
  return `\uFEFF${[['Date', 'Store', 'Item', 'On the receipt', 'Quantity', 'Unit', 'Price'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}
