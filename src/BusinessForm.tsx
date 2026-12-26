import { useState } from 'react'
import type { Business } from './types'
import { Btn, Field, Sheet, T } from './ui'

/** What the admin wants on every PDF. */
export function BusinessForm({ business, onClose, onSave }: { business?: Business; onClose: () => void; onSave: (b: Business) => void }) {
  const [f, setF] = useState({
    phone: business?.phone ?? '', email: business?.email ?? '', address: business?.address ?? '', howToPay: business?.howToPay ?? '', terms: business?.terms ?? '',
  })
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
  const clean = (text: string) => text.trim() || undefined
  return (
    <Sheet title="Details on the PDF" onClose={onClose}>
      <T small tone="muted">Customers see this on every quote, invoice and receipt. Leave out what you don't want to show.</T>
      <Field id="our-phone" label="Business phone" inputMode="tel" value={f.phone} onChangeText={set('phone')} />
      <Field id="our-email" label="Business email" inputMode="email" autoCapitalize="none" value={f.email} onChangeText={set('email')} />
      <Field id="our-address" label="Address or city" value={f.address} onChangeText={set('address')} />
      <Field id="our-pay" label="How to pay, like your Cash App and Venmo names" multiline value={f.howToPay} onChangeText={set('howToPay')} />
      <Field id="our-terms" label="Good to know, like your deposit or cancellation rule" multiline value={f.terms} onChangeText={set('terms')} />
      <Btn gold onPress={() => onSave({ id: 'main', phone: clean(f.phone), email: clean(f.email), address: clean(f.address), howToPay: clean(f.howToPay), terms: clean(f.terms) })}>Save</Btn>
    </Sheet>
  )
}
