import { PDFDocument, StandardFonts } from 'pdf-lib'
import { expect, it } from 'vitest'
import { docNumber, makePdf, pdfName, plain, type PdfInput } from './pdf'
import { servingFee, withMenu } from './menu'
import type { Entry, Job } from './types'

const job: Job = {
  id: 'ab-12cd', client: 'Ɛlikya & Zoé 🎉', date: '2027-01-01', time: '18:08', guests: 200, prepMinutes: 0, price: 400000, status: 'Booked', reminders: [],
  packageId: 'p', packageName: 'Pak 1', includes: 'Kabobs\nMbisi\nMaboke\nMadeso',
}
const pay: Entry = { id: 'e', kind: 'sale', side: 'catering', jobId: job.id, date: '2026-12-26', amount: 100000, method: 'Cash App', createdAt: 1 }
const input: PdfInput = { kind: 'Quote', job, entries: [pay], packages: [{ id: 'p', name: 'Pak 1', price: 2000, per: 'guest', active: true }], today: '2026-12-26' }
const pages = async (more: Partial<PdfInput>) => {
  const made = await makePdf({ ...input, ...more })
  const count = (await PDFDocument.load(made.bytes)).getPageCount()
  // What the app shows has the same pages as the file.
  expect(made.pages.length).toBe(count)
  expect(made.pages.every((shapes) => shapes.some((x) => x.is === 'text' && x.text === 'Thank you!'))).toBe(true)
  return count
}

it('makes every kind, with or without details', async () => {
  for (const kind of ['Quote', 'Invoice', 'Receipt'] as const) expect(await pages({ kind })).toBe(1)
  expect(await pages({ job: { ...job, taxRate: 600 }, entries: [] })).toBe(1)
  expect(await pages({ business: { id: 'main', phone: '1', howToPay: 'Cash App: $x\nVenmo', terms: 'Deposit' } })).toBe(1)
  expect(await pages({ job: { ...job, price: 0, guests: 0, includes: undefined, packageName: undefined }, kind: 'Receipt' })).toBe(1)
})
it('shows the extras, the fees and the last payment', async () => {
  const business = withMenu()
  const fees = [{ name: 'Serving fee', amount: servingFee(business, 200) }, { name: 'Goat Stew', amount: 5000 }]
  const words = async (entries: Entry[]) => {
    const made = await makePdf({ ...input, entries, business, job: { ...job, price: 440000, fees } })
    return made.pages.flat().flatMap((x) => (x.is === 'text' ? [x.text] : [])).join(' ')
  }
  const quote = await words([])
  for (const text of ['$4,000.00', '$20.00', '$350.00', '$50.00', '$4,400.00', 'A deposit of $500.00', 'The rest is due now.']) expect(quote).toContain(text)
  expect((await makePdf({ ...input, business, today: '2026-12-01' })).pages.flat().some((x) => x.is === 'text' && x.text.includes('is due by Fri, Dec 18, 2026'))).toBe(true)
  const paid = await words([pay])
  expect(paid).not.toContain('A deposit of')
  expect(paid).toContain('$3,400.00 is due now')
})
it('knows the serving fee', () => {
  expect([99, 100, 150, 175, 200, 300, 301].map((n) => servingFee(withMenu(), n) / 100)).toEqual([0, 200, 200, 0, 350, 350, 0])
})
it('goes on to more pages, also with one endless word', async () => {
  const includes = Array.from({ length: 150 }, (_, i) => `Dish ${i}`).join('\n')
  expect(await pages({ job: { ...job, includes, requests: 'x'.repeat(3000) } })).toBeGreaterThan(2)
})
it('keeps French letters and makes Lingala letters plain', async () => {
  const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica)
  expect(plain('Zoé ɛlɔkɔ 🎉!\t', new Set(font.getCharacterSet()))).toBe('Zoé eloko ! ')
})
it('names and numbers the paper', () => {
  expect(pdfName('Quote', { ...job, client: 'Sarah/Paul: "2027"' })).toBe('Miss Milolo quote SarahPaul 2027.pdf')
  expect([docNumber('Invoice', job, 1), docNumber('Receipt', job, 2)]).toEqual(['INV-20270101-12CD', 'R-20270101-12CD-2'])
})
