import { fromDay, niceTime } from './dates'
import { dollars } from './money'
import { jobMoney, newestFirst } from './reports'
import type { Entry, Job, Package } from './types'

const longDay = (day: string) => fromDay(day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
const HEAD = 'Miss Milolo Cuisine'
const FOOT = 'Tolambaka kaka\nmissmilolo.org'

/** What a package includes is kept as text with one item on each line. */
export const itemsOf = (text?: string) => (text ?? '').split('\n').map((x) => x.trim()).filter(Boolean)

const lines = (list: (string | false | undefined)[]) => list.filter((l) => l !== false && l !== undefined).join('\n')

const event = (job: Job) => [
  `Date: ${longDay(job.date)}${job.time ? `, ${niceTime(job.time)}` : ''}`,
  job.place && `Place: ${job.place}`,
  job.guests > 0 && `Guests: ${job.guests}`,
]

export function quoteText(job: Job, entries: Entry[]) {
  const { sold, owed } = jobMoney(job, entries)
  const items = itemsOf(job.includes)
  return lines([
    HEAD, `Catering quote for ${job.client}`, '', ...event(job).map((l) => l || undefined), '',
    !!job.packageName && `Package: ${job.packageName}`,
    ...(items.length ? ['Included:', ...items.map((x) => `- ${x}`)] : []),
    !!job.requests && `You asked for: ${job.requests}`,
    !!(job.packageName || job.includes || job.requests) && '',
    `Price: ${dollars(job.price)}`,
    sold > 0 && `Already paid: ${dollars(sold)}`,
    sold > 0 && `Left to pay: ${dollars(owed)}`,
    '', FOOT,
  ])
}

export function receiptText(job: Job, entries: Entry[]) {
  const { sold, owed } = jobMoney(job, entries)
  const payments = entries.filter((e) => e.jobId === job.id && e.kind === 'sale').sort(newestFirst).reverse()
  return lines([
    HEAD, `Receipt for ${job.client}`, '', ...event(job).map((l) => l || undefined), '',
    'Payments received:', ...payments.map((p) => `${longDay(p.date)}: ${dollars(p.amount)}, ${p.method}`), '',
    job.price > 0 && `Price: ${dollars(job.price)}`,
    `Total paid: ${dollars(sold)}`,
    job.price > 0 && `Left to pay: ${dollars(owed)}`,
    '', 'Thank you!', FOOT,
  ])
}

/** WhatsApp wants the country code and digits only. Ten digits are read as a US number. */
export function whatsappLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, '')
  const number = phone.trim().startsWith('+') || digits.length !== 10 ? digits.replace(/^00/, '') : `1${digits}`
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
}

export const emailLink = (to: string, subject: string, text: string) =>
  `mailto:${encodeURIComponent(to.trim()).replace('%40', '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`

export const packagePrice = (p: Package, guests: number) => (p.per === 'guest' ? p.price * guests : p.price)
export const packageLine = (p: Package) =>
  `${dollars(p.price)} ${p.per === 'guest' ? 'per guest' : 'for the event'}${p.minGuests ? `, from ${p.minGuests} guests` : ''}`
