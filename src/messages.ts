import { longDay } from './dates'
import { dollars } from './money'
import { jobMoney } from './reports'
import type { Entry, Job, Package } from './types'

/** What a package includes is kept as text with one item on each line. */
export const itemsOf = (text?: string) => (text ?? '').split('\n').map((x) => x.trim()).filter(Boolean)

export type DocKind = 'Quote' | 'Invoice' | 'Receipt'

/** The short message that goes with the PDF. */
export function coverText(kind: DocKind, job: Job, entries: Entry[]) {
  const { sold, owed, total, taxDue } = jobMoney(job, entries)
  const day = longDay(job.date)
  const money = {
    Quote: `The price is ${dollars(total)}${taxDue ? ', with tax' : ''}.`,
    Invoice: owed > 0 ? `${dollars(owed)} is left to pay.` : 'It is fully paid.',
    Receipt: `We received ${dollars(sold)}.${owed > 0 ? ` ${dollars(owed)} is left to pay.` : ' It is fully paid.'}`,
  }[kind]
  return `Hello ${job.client},\n\nHere is your ${kind.toLowerCase()} from Miss Milolo Cuisine for ${day}. ${money}\n\nThank you!\nMiss Milolo Cuisine\nTolambaka kaka\nmissmilolo.org`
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
export const packageLine = (p: Package) => !p.price ? 'No price yet' :
  `${dollars(p.price)} ${p.per === 'guest' ? 'per guest' : 'for the event'}${p.minGuests ? `, from ${p.minGuests} guests` : ''}`
