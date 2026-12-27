import { toDay } from './dates'
import type { Store } from './types'

export interface Receipt { amount?: number; date?: string; storeId?: string; storeName?: string }

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

/** Amounts on one line, in cents. The reader sometimes sees a comma or a space where the point is. */
const amounts = (line: string) =>
  [...line.replace(/(\d)[oO](?=\d|\b)/g, '$10').matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{1,6})\s?[.,]\s?(\d{2})(?![\d%])/g)].map((m) => Number(m[1].replace(/,/g, '')) * 100 + Number(m[2]))

/** The line that says what was paid. Better words come first. */
const TOTALS = [/grand\s*t[o0]ta[l1i]|t[o0]ta[l1i]\s*(due|paid|purchase|sale)|am(oun)?t\s*(due|paid)|balance\s*due/i, /\bt[o0]ta[l1i]\b/i, /\bbalance\b/i, /\b(visa|mastercard|debit|credit|amex|discover)\b/i]
const NOT_TOTAL = /sub\s*-?\s*t[o0]t|sav(ed|ings)|discount|items?\b|points|tax\s*t[o0]tal|t[o0]tal\s*tax|change\s*due/i

function findAmount(lines: string[]) {
  for (const words of TOTALS) {
    const found = lines.flatMap((line, i) => {
      if (!words.test(line) || NOT_TOTAL.test(line)) return []
      const here = amounts(line)
      // Some receipts print the number under the word.
      return here.length ? [here[here.length - 1]] : amounts(lines[i + 1] ?? '').slice(-1)
    }).filter(Boolean)
    if (found.length) return found[found.length - 1]
  }
}

function findDate(text: string, today: string) {
  const good = (y: number, m: number, d: number) => {
    const at = new Date(y < 100 ? 2000 + y : y, m - 1, d)
    const day = toDay(at)
    // A day that does not exist, is still to come, or is years ago was read wrong.
    return at.getMonth() === m - 1 && at.getDate() === d && day <= today && day >= `${Number(today.slice(0, 4)) - 2}${today.slice(4)}` ? day : undefined
  }
  const tries = [
    ...[...text.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/g)].map((m) => good(+m[3], +m[1], +m[2])),
    ...[...text.matchAll(/\b(20\d{2})[/.-](\d{1,2})[/.-](\d{1,2})\b/g)].map((m) => good(+m[1], +m[2], +m[3])),
    ...[...text.matchAll(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(20\d{2})\b/gi)].map((m) => good(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2])),
  ]
  return tries.find(Boolean)
}

const letters = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
/** How many letters must change to make one word into the other. */
function apart(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]))
    row = next
  }
  return row[b.length]
}

/** Finds a store of the list, also when a letter was read or typed wrong: "krogger" is Kroger. */
function findStore(lines: string[], stores: Store[]) {
  let best: { id: string; miss: number; size: number } | undefined
  for (const store of stores) {
    const name = letters(store.name)
    if (name.length < 3) continue
    const allowed = name.length < 5 ? 0 : name.length < 9 ? 1 : 2
    for (const line of lines) {
      const words = line.split(/\s+/).map(letters).filter(Boolean)
      for (let i = 0; i < words.length; i++) {
        for (let n = 1; n <= 4 && i + n <= words.length; n++) {
          const miss = apart(name, words.slice(i, i + n).join(''))
          if (miss <= allowed && (!best || miss < best.miss || (miss === best.miss && name.length > best.size))) best = { id: store.id, miss, size: name.length }
        }
      }
    }
  }
  return best?.id
}

/** The name is mostly on top, above the address and phone. */
function guessName(lines: string[]) {
  const line = lines.slice(0, 5).map((l) => l.replace(/[^\p{L}\p{N}&' -]/gu, ' ').replace(/\s+/g, ' ').trim())
    .find((l) => (l.match(/\p{L}/gu) ?? []).length >= 4 && (l.match(/\p{L}/gu) ?? []).length / l.length > 0.7 && !/welcome|receipt|thank|store\b|cashier|manager|total|tax|visa|debit/i.test(l))
  return line?.replace(/^[\s&'-]+|[\s&'-]+$/g, '').slice(0, 40).toLowerCase().replace(/(^|[\s&-])\p{L}/gu, (c) => c.toUpperCase())
}

/** Finds what was paid, when and where in the letters of a receipt. What is not sure is left out.
 *  The same receipt can be read in more than one way: numbers come from the first that has them, a new name from the last. */
export function parseReceipt(texts: string[], stores: Store[], today: string): Receipt {
  const reads = texts.map((text) => text.split('\n').map((l) => l.trim()).filter(Boolean))
  const first = <V>(find: (lines: string[]) => V | undefined, from = reads) => { for (const lines of from) { const v = find(lines); if (v) return v } }
  const storeId = first((lines) => findStore(lines, stores))
  const amount = first(findAmount)
  return { amount, date: first((lines) => findDate(lines.join('\n'), today)), storeId, storeName: storeId || !amount ? undefined : first(guessName, [...reads].reverse()) }
}
