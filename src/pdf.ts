import { PDFDocument, rgb, StandardFonts, type PDFPage } from 'pdf-lib'
import { addDays, longDay, niceTime } from './dates'
import { LOGO_JPG } from './logo-data'
import { sumLines } from './menu'
import { itemsOf, packagePrice, type DocKind } from './messages'
import { dollars, percent } from './money'
import { jobMoney, newestFirst } from './reports'
import type { Business, Entry, Job, Package } from './types'

const ink = (h: string) => rgb(...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]))
// The colours of the logo.
const RED = '#7a0406'
const GOLD = '#e0ab45'
const CREAM = '#fff6e0'
const SAND = '#fbf3e3'
const INK = '#2a1a16'
const SOFT = '#75645c'
const LINE = '#e6d9c3'

export const WIDTH = 612
export const HEIGHT = 792
const EDGE = 48
const RIGHT = WIDTH - EDGE
const FOOT = 70

export type Face = 'regular' | 'bold' | 'title' | 'italic'
/** One thing on a page, in points from the top left, so the app can show the same page on its screen. `y` of a text is the line it stands on. */
export type Shape =
  | { is: 'text'; text: string; x: number; y: number; size: number; face: Face; color: string; right?: boolean }
  | { is: 'box'; x: number; y: number; width: number; height: number; color: string; round?: boolean }
  | { is: 'logo'; x: number; y: number; width: number; height: number }

export interface PdfInput { kind: DocKind; job: Job; entries: Entry[]; packages: Package[]; business?: Business; today: string }

/** The same job keeps the same number. A receipt also counts its payments. */
export function docNumber(kind: DocKind, job: Job, payments: number) {
  const letter = { Quote: 'Q', Invoice: 'INV', Receipt: 'R' }[kind]
  return `${letter}-${job.date.replace(/-/g, '')}-${job.id.replace(/\W/g, '').slice(-4).toUpperCase()}${kind === 'Receipt' ? `-${payments}` : ''}`
}

export const pdfName = (kind: DocKind, job: Job) =>
  `Miss Milolo ${kind.toLowerCase()} ${job.client.replace(/[^\p{L}\p{N} -]/gu, '').trim().slice(0, 60)}`.trim() + '.pdf'

/** The built-in PDF fonts have no emoji and few special letters. Those become the nearest plain letter or are left out. */
export function plain(text: string, known: Set<number>) {
  const near: Record<string, string> = { ɛ: 'e', Ɛ: 'E', ɔ: 'o', Ɔ: 'O', ŋ: 'n', Ŋ: 'N' }
  return Array.from(text.normalize('NFC'), (c) => {
    if (known.has(c.codePointAt(0)!)) return c
    if (/\s/.test(c)) return ' '
    return Array.from(near[c] ?? c.normalize('NFD')).filter((x) => known.has(x.codePointAt(0)!)).join('')
  }).join('')
}

export async function makePdf({ kind, job, entries, packages, business, today }: PdfInput) {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`${kind} for ${job.client}`)
  pdf.setAuthor('Miss Milolo Cuisine')
  const fonts = {
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    title: await pdf.embedFont(StandardFonts.TimesRomanBold),
    italic: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
  }
  const known = new Set(fonts.regular.getCharacterSet())
  const logo = await pdf.embedJpg(LOGO_JPG)
  const pages: { page: PDFPage; shapes: Shape[] }[] = []
  const newPage = () => { pages.push({ page: pdf.addPage([WIDTH, HEIGHT]), shapes: [] }); return pages[pages.length - 1] }
  let on = newPage()
  let y = 0

  type Look = { size?: number; font?: Face; color?: string; right?: boolean }
  const wide = (text: string, { size = 10, font = 'regular' }: Look = {}) => fonts[font].widthOfTextAtSize(plain(text, known), size)
  const put = (text: string, x: number, at: number, look: Look = {}) => {
    const { size = 10, font = 'regular', color = INK, right } = look
    const words = plain(text, known)
    on.page.drawText(words, { x: right ? x - wide(text, look) : x, y: at, size, font: fonts[font], color: ink(color) })
    on.shapes.push({ is: 'text', text: words, x, y: HEIGHT - at, size, face: font, color, right })
  }
  /** Cuts text into lines that fit. A word that is too long on its own is cut too. */
  const wrap = (text: string, max: number, look: Look = {}) => text.split('\n').flatMap((part) => {
    const lines: string[] = []
    let line = ''
    for (const word of part.trim().split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word
      if (wide(longer, look) <= max) { line = longer; continue }
      if (line) lines.push(line)
      line = ''
      for (const c of word) {
        if (wide(line + c, look) > max) { lines.push(line); line = '' }
        line += c
      }
    }
    return [...lines, line]
  })
  const box = (x: number, top: number, width: number, height: number, color: string) => {
    on.page.drawRectangle({ x, y: top - height, width, height, color: ink(color) })
    on.shapes.push({ is: 'box', x, y: HEIGHT - top, width, height, color })
  }
  /** Goes to a new page when this much room is not left. */
  const need = (height: number) => {
    if (y - height >= FOOT) return
    on = newPage()
    box(0, HEIGHT, WIDTH, 14, RED)
    box(0, HEIGHT - 14, WIDTH, 3, GOLD)
    y = HEIGHT - 50
  }
  const heading = (text: string, x = EDGE) => put(text.toUpperCase(), x, y, { size: 8.5, font: 'bold', color: RED })

  const { sold, owed, taxDue: tax, total } = jobMoney(job, entries)
  const payments = entries.filter((e) => e.jobId === job.id && e.kind === 'sale').sort(newestFirst).reverse()

  // Top
  box(0, HEIGHT, WIDTH, 142, RED)
  box(0, HEIGHT - 142, WIDTH, 4, GOLD)
  box(EDGE - 2, HEIGHT - 14, 116, 116, GOLD)
  on.page.drawImage(logo, { x: EDGE, y: HEIGHT - 128, width: 112, height: 112 })
  on.shapes.push({ is: 'logo', x: EDGE, y: 16, width: 112, height: 112 })
  put('Miss Milolo Cuisine', EDGE + 132, HEIGHT - 58, { size: 22, font: 'title', color: CREAM })
  put('Tolambaka kaka', EDGE + 132, HEIGHT - 79, { size: 14, font: 'italic', color: GOLD })
  const contact = [business?.phone, business?.email, business?.address].filter(Boolean) as string[]
  put([business?.phone, 'missmilolo.org'].filter(Boolean).join('   |   '), EDGE + 132, HEIGHT - 104, { size: 9.5, color: CREAM })
  put(kind.toUpperCase(), RIGHT, HEIGHT - 58, { size: 24, font: 'bold', color: GOLD, right: true })
  put(docNumber(kind, job, payments.length), RIGHT, HEIGHT - 79, { size: 9.5, color: CREAM, right: true })
  put(longDay(today), RIGHT, HEIGHT - 94, { size: 9.5, color: CREAM, right: true })

  // Customer and event
  y = HEIGHT - 180
  const middle = WIDTH / 2 + 10
  heading('For')
  heading('Event', middle)
  const column = (x: number, rows: [string, Look][]) => {
    let at = y - 17
    for (const [text, look] of rows) for (const line of wrap(text, WIDTH / 2 - EDGE - 20, look)) { put(line, x, at, look); at -= (look.size ?? 10) + 5 }
    return at
  }
  const strong: Look = { size: 13, font: 'bold' }
  y = Math.min(
    column(EDGE, [[job.client, strong], ...[job.phone, job.email].flatMap((x): [string, Look][] => (x ? [[x, { color: SOFT }]] : []))]),
    column(middle, [
      [longDay(job.date), strong],
      ...[job.time && niceTime(job.time), job.guests > 0 && `${job.guests} guests`, job.place].flatMap((x): [string, Look][] => (x ? [[x, { color: SOFT }]] : [])),
    ]),
  ) - 18

  // What is sold
  const row = (cells: [string, number][], look: Look) => cells.forEach(([text, x]) => put(text, x, y, { ...look, right: true }))
  const pack = packages.find((p) => p.id === job.packageId)
  const food = job.price - sumLines(job.fees)
  // The price of one guest is only shown when it really gives the agreed price.
  const each = pack?.per === 'guest' && job.guests > 0 && packagePrice(pack, job.guests) === food ? pack.price : undefined
  need(60)
  box(EDGE, y + 14, RIGHT - EDGE, 24, RED)
  put('What we prepare', EDGE + 12, y - 2, { font: 'bold', color: CREAM })
  y -= 2
  row([...(each ? [['Guests', 400], ['Per guest', 475]] as [string, number][] : []), ['Price', RIGHT - 12]], { font: 'bold', color: CREAM })
  y -= 28
  row([...(each ? [[String(job.guests), 400], [dollars(each), 475]] as [string, number][] : []), [food ? dollars(food) : '', RIGHT - 12]], { size: 11 })
  for (const line of wrap(job.packageName || 'Catering', 280, { size: 12, font: 'bold' })) { put(line, EDGE + 12, y, { size: 12, font: 'bold' }); y -= 16 }
  y -= 4
  const items = itemsOf(job.includes)
  const two = items.length > 5
  const itemWidth = two ? 230 : 460
  for (let i = 0; i < items.length; i += two ? 2 : 1) {
    const pair = items.slice(i, i + (two ? 2 : 1)).map((x) => wrap(x, itemWidth - 14))
    const height = Math.max(...pair.map((p) => p.length)) * 14
    need(height)
    pair.forEach((lines, n) => {
      const x = EDGE + 12 + n * (itemWidth + 10)
      on.page.drawCircle({ x: x + 3, y: y + 3.5, size: 2, color: ink(GOLD) })
      on.shapes.push({ is: 'box', x: x + 1, y: HEIGHT - y - 5.5, width: 4, height: 4, color: GOLD, round: true })
      lines.forEach((line, k) => put(line, x + 14, y - k * 14))
    })
    y -= height
  }
  if (job.fees?.length) {
    y -= 10
    for (const l of job.fees) {
      const lines = wrap(l.name, 380, { size: 11, font: 'bold' })
      need(lines.length * 14 + 6)
      put(l.amount ? dollars(l.amount) : 'Included', RIGHT - 12, y, { size: 11, right: true })
      for (const line of lines) { put(line, EDGE + 12, y, { size: 11, font: 'bold' }); y -= 14 }
      y -= 4
    }
  }
  if (job.requests && kind !== 'Receipt') {
    y -= 8
    const lines = wrap(job.requests, RIGHT - EDGE - 24, { size: 9.5 })
    need(28)
    put('You also asked for', EDGE + 12, y, { size: 9.5, font: 'bold', color: SOFT })
    y -= 14
    for (const line of lines) { need(14); put(line, EDGE + 12, y, { size: 9.5, color: SOFT }); y -= 13 }
  }
  y -= 6
  box(EDGE, y + 0.5, RIGHT - EDGE, 1, LINE)
  y -= 26

  // Payments
  if (payments.length && kind !== 'Quote') {
    need(40)
    heading('Payments received')
    y -= 18
    for (const p of payments) {
      need(18)
      put(longDay(p.date), EDGE, y)
      put(p.method, EDGE + 150, y, { color: SOFT })
      put(dollars(p.amount), RIGHT - 12, y, { right: true })
      y -= 17
    }
    y -= 14
  }

  // Money
  const unpaid = kind === 'Quote' && !sold
  const sums: [string, string][] = !job.price ? [] : [
    ...(tax || !unpaid ? [['Price', dollars(job.price)] as [string, string]] : []),
    ...(tax ? [[`Sales tax, ${percent(job.taxRate!)}`, dollars(tax)] as [string, string]] : []),
    ...(tax && !unpaid ? [['Total', dollars(total)] as [string, string]] : []),
    ...(unpaid ? [] : [['Paid', dollars(sold)] as [string, string]]),
  ]
  const last: [string, string] = unpaid ? ['Total', dollars(total)] : !job.price ? ['Paid', dollars(sold)] : owed > 0 ? ['Left to pay', dollars(owed)] : ['Paid in full', dollars(sold)]
  need(sums.length * 18 + 50)
  const left = RIGHT - 230
  for (const [name, value] of sums) { put(name, left + 12, y, { color: SOFT }); put(value, RIGHT - 12, y, { right: true }); y -= 18 }
  box(left, y + 10, 230, 36, GOLD)
  put(last[0], left + 12, y - 13, { size: 12, font: 'bold' })
  put(last[1], RIGHT - 12, y - 14, { size: 16, font: 'bold', right: true })
  y -= 56

  // How to pay, and the notes
  const deposit = Math.min(business?.deposit ?? 0, total) - sold
  const dueDay = business?.finalDays ? addDays(job.date, -business.finalDays) : ''
  const due = dueDay && (dueDay > today ? `by ${longDay(dueDay)}` : 'now')
  // The deposit is only asked for while it is not paid.
  const plan = job.price && owed > 0 ? [
    deposit > 0 && `A deposit of ${dollars(business!.deposit!)} books your date. It is not refundable, and it counts toward your final payment.`,
    due && `${deposit > 0 ? 'The rest' : dollars(owed)} is due ${due}.`,
  ].filter(Boolean).join('\n') : ''
  const blocks: [string, string | undefined][] = [
    ['Deposit and last payment', plan],
    ['How to pay', kind !== 'Receipt' || owed > 0 ? business?.howToPay : undefined],
    ['Good to know', kind === 'Receipt' ? undefined : business?.terms],
  ]
  for (const [name, text] of blocks) {
    if (!text) continue
    const lines = wrap(text, RIGHT - EDGE - 28)
    const height = lines.length * 14 + 34
    if (height < HEIGHT - 200) need(height - 20)
    box(EDGE, y + 14, RIGHT - EDGE, height - 6, SAND)
    box(EDGE, y + 14, 4, height - 6, GOLD)
    put(name, EDGE + 16, y - 4, { font: 'bold', color: RED })
    lines.forEach((line, i) => put(line, EDGE + 16, y - 20 - i * 14))
    y -= height + 8
  }

  // Bottom of every page
  pages.forEach((p, i) => {
    on = p
    box(EDGE, 52.5, RIGHT - EDGE, 1, GOLD)
    put('Thank you!', EDGE, 34, { size: 13, font: 'italic', color: RED })
    const line = [...contact, 'missmilolo.org'].join('   |   ')
    put(pages.length > 1 ? `${line}   |   ${i + 1} of ${pages.length}` : line, RIGHT, 35, { size: 8, color: SOFT, right: true })
  })
  return { bytes: await pdf.save(), pages: pages.map((p) => p.shapes) }
}
