import { useState } from 'react'
import { newId } from './data/backend'
import { fromItems, ItemsField, toItems } from './ItemsField'
import { moneyInput, parseMoney } from './money'
import type { Package } from './types'
import { Btn, Chips, Field, s, Sheet, T, Two } from './ui'

const PER = { 'Per guest': 'guest', 'For the event': 'event' } as const

export function PackageForm({ pack, onClose, onSave, onDelete }: {
  pack?: Package; onClose: () => void; onSave: (p: Package) => void; onDelete: (p: Package) => void
}) {
  const [name, setName] = useState(pack?.name ?? '')
  const [price, setPrice] = useState(moneyInput(pack?.price ?? 0))
  const [per, setPer] = useState<keyof typeof PER>(pack?.per === 'event' ? 'For the event' : 'Per guest')
  const [min, setMin] = useState(pack?.minGuests ? String(pack.minGuests) : '')
  const [includes, setIncludes] = useState(() => toItems(pack?.includes))
  const [error, setError] = useState('')

  const submit = () => {
    const cents = parseMoney(price)
    if (!name.trim()) return setError('Type the package name.')
    if (!cents) return setError('Type the price, like 20 or 180.50')
    if (min.trim() && !/^\d+$/.test(min.trim())) return setError('The smallest number of guests must be a whole number.')
    onSave({
      id: pack?.id ?? newId(), name: name.trim(), price: cents, per: PER[per], minGuests: Number(min) || undefined,
      includes: fromItems(includes), active: pack?.active ?? true,
    })
  }
  return (
    <Sheet title={pack ? 'Change package' : 'New package'} onClose={onClose}>
      <Field id="package-name" label="Package name" autoFocus={!pack} value={name} onChangeText={setName} />
      <Field id="package-price" label="Price, $" inputMode="decimal" value={price} onChangeText={setPrice} />
      <Chips label="The price is" options={Object.keys(PER) as (keyof typeof PER)[]} value={per} onPick={setPer} />
      <Field id="package-min" label="Smallest number of guests, if any" inputMode="numeric" value={min} onChangeText={setMin} />
      <ItemsField id="package-includes" label="What is included" value={includes} onChange={setIncludes} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {pack && <Btn danger style={s.half} onPress={() => onDelete(pack)}>Delete</Btn>}
        {pack && <Btn style={s.half} onPress={() => onSave({ ...pack, active: !pack.active })}>{pack.active ? 'Hide' : 'Show again'}</Btn>}
      </Two>
      <Btn gold onPress={submit}>Save</Btn>
      {pack && <T small tone="muted">Jobs that already use this package keep their own price and menu.</T>}
    </Sheet>
  )
}
