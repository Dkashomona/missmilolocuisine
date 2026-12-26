const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** 600 is shown as 6%. */
export const percent = (rate: number) => `${rate / 100}%`
/** Reads "6" or "6.25%". Gives null for anything that is not a tax between 0 and 100. */
export function parsePercent(text: string) {
  const clean = text.trim().replace(/\s*%$/, '').replace(',', '.')
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(clean)) return null
  return Math.round(Number(clean) * 100)
}

export const dollars = (cents: number) => fmt.format(cents / 100)

/** "1,234.5" or "$12" to cents. Null when it is not a plain amount. */
export function parseMoney(text: string): number | null {
  const s = text.trim().replace(/^\$\s*/, '')
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{0,2})?$/.test(s) || !/\d/.test(s)) return null
  const [whole, part = ''] = s.replaceAll(',', '').split('.')
  return Number(whole || 0) * 100 + Number(part.padEnd(2, '0'))
}

export const moneyInput = (cents: number) => (cents ? (cents / 100).toFixed(2) : '')
