import { useState } from 'react'
import { parsePercent } from './money'
import type { Business } from './types'
import { Btn, Field, Sheet, T } from './ui'

/** What the admin wants on every PDF. */
export function BusinessForm({ business, onClose, onSave }: { business?: Business; onClose: () => void; onSave: (b: Business) => void }) {
  const [f, setF] = useState({
    phone: business?.phone ?? '', email: business?.email ?? '', address: business?.address ?? '', howToPay: business?.howToPay ?? '', terms: business?.terms ?? '',
    tax: business?.taxRate ? String(business.taxRate / 100) : '',
  })
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
  const clean = (text: string) => text.trim() || undefined
  const [error, setError] = useState('')
  const submit = () => {
    const taxRate = f.tax.trim() ? parsePercent(f.tax) : 0
    if (taxRate === null) return setError('Type the tax like 6 or 6.25')
    onSave({
      id: 'main', phone: clean(f.phone), email: clean(f.email), address: clean(f.address), howToPay: clean(f.howToPay), terms: clean(f.terms), taxRate: taxRate || undefined,
    })
  }
  return (
    <Sheet title="Business details and tax" onClose={onClose}>
      <Field id="our-tax" label="Sales tax for catering, %. Leave empty for no tax" inputMode="decimal" value={f.tax} onChangeText={set('tax')} />
      <T small tone="muted">The tax is added on top of the price of new jobs. You can turn it off for one job. Old jobs stay as they are.</T>
      <T small tone="muted">Customers see the rest on every quote, invoice and receipt. Leave out what you don't want to show.</T>
      <Field id="our-phone" label="Business phone" inputMode="tel" value={f.phone} onChangeText={set('phone')} />
      <Field id="our-email" label="Business email" inputMode="email" autoCapitalize="none" value={f.email} onChangeText={set('email')} />
      <Field id="our-address" label="Address or city" value={f.address} onChangeText={set('address')} />
      <Field id="our-pay" label="How to pay, like your Cash App and Venmo names" multiline value={f.howToPay} onChangeText={set('howToPay')} />
      <Field id="our-terms" label="Good to know, like your deposit or cancellation rule" multiline value={f.terms} onChangeText={set('terms')} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Btn gold onPress={submit}>Save</Btn>
    </Sheet>
  )
}
