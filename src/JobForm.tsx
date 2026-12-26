import { useState } from 'react'
import type { Ctx } from './App'
import { busyText } from './calendar'
import { newId } from './data/backend'
import { fromItems, ItemsField, toItems } from './ItemsField'
import { packageLine, packagePrice } from './messages'
import { dollars, moneyInput, parseMoney, percent } from './money'
import { DateInput } from './platform/DateInput'
import { jobTax } from './reports'
import { JOB_STATUSES, type Job } from './types'
import { Btn, Check, Chips, Field, Labeled, s, Select, Sheet, T, Two } from './ui'

export function JobForm({ ctx, job, date, onClose, onSave, onDelete }: {
  ctx: Ctx; job?: Job; date?: string; onClose: () => void; onSave: (j: Job) => void; onDelete: (j: Job) => void
}) {
  const [f, setF] = useState({
    client: job?.client ?? '', phone: job?.phone ?? '', email: job?.email ?? '', date: job?.date ?? date ?? '', time: job?.time ?? '', place: job?.place ?? '',
    guests: job?.guests ? String(job.guests) : '', requests: job?.requests ?? '', price: moneyInput(job?.price ?? 0),
    hours: job ? String(Math.floor(job.prepMinutes / 60)) : '', minutes: job ? String(job.prepMinutes % 60) : '',
  })
  const [packId, setPackId] = useState(job?.packageId ?? '')
  const offered = job?.taxRate || ctx.rows.business.find((b) => b.id === 'main')?.taxRate
  // On for a new job when the admin set a tax. An old job stays as it was.
  const [taxed, setTaxed] = useState(job ? !!job.taxRate : !!offered)
  const [includes, setIncludes] = useState(() => toItems(job?.includes))
  const [status, setStatus] = useState(job?.status ?? 'Asking')
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
  const packs = ctx.rows.packages.filter((p) => p.active || p.id === packId).sort((a, b) => a.name.localeCompare(b.name))
  const pack = packs.find((p) => p.id === packId)
  // A job keeps the name it was saved with, also when the package is renamed or deleted.
  const packName = packId && packId === job?.packageId ? job.packageName : pack?.name
  const priceFor = (id: string, guests: string) => {
    const p = packs.find((x) => x.id === id)
    return p ? moneyInput(packagePrice(p, Number(guests) || 0)) : ''
  }
  const pickPack = (id: string) => {
    setPackId(id)
    const p = packs.find((x) => x.id === id)
    if (!p) return
    setIncludes(toItems(p.includes))
    setF({ ...f, price: priceFor(id, f.guests) })
  }
  // The price follows the guests until someone types their own price.
  const setGuests = (guests: string) =>
    setF({ ...f, guests, price: pack && (!f.price || f.price === priceFor(packId, f.guests)) ? priceFor(packId, guests) : f.price })
  const typed = parseMoney(f.price) ?? 0
  const busy = f.date ? busyText(f.date, ctx.rows, job?.id) : ''
  const hasMoney = job && ctx.rows.entries.some((e) => e.jobId === job.id)

  const submit = () => {
    const whole = (n: string) => (n.trim() === '' ? 0 : /^\d+$/.test(n.trim()) ? Number(n) : NaN)
    const price = f.price.trim() ? parseMoney(f.price) : 0
    const [guests, hours, minutes] = [whole(f.guests), whole(f.hours), whole(f.minutes)]
    if (!f.client.trim()) return setError('Type who the event is for.')
    if (!f.date) return setError('Pick the event day.')
    if (price === null) return setError('Type the price like 1200 or 1,200.50')
    if ([guests, hours, minutes].some(Number.isNaN)) return setError('Guests and prep time must be whole numbers.')
    onSave({
      id: job?.id ?? newId(), client: f.client.trim(), phone: f.phone.trim() || undefined, email: f.email.trim() || undefined, date: f.date,
      time: f.time || undefined, place: f.place.trim() || undefined, guests, requests: f.requests.trim() || undefined,
      packageId: packId || undefined, packageName: packName || undefined, includes: fromItems(includes),
      prepMinutes: hours * 60 + minutes, price, taxRate: taxed ? offered : undefined, status, reminders: job?.reminders ?? [],
    })
  }

  return (
    <Sheet title={job ? 'Change catering job' : 'New catering job'} onClose={onClose}>
      <Field id="client" label="Customer or event" value={f.client} onChangeText={set('client')} />
      <Two>
        <Labeled label="Event day" style={s.half}><DateInput id="date" label="Event day" value={f.date} onChange={set('date')} /></Labeled>
        <Labeled label="Time" style={s.half}><DateInput id="time" label="Time" mode="time" value={f.time} onChange={set('time')} /></Labeled>
      </Two>
      {busy !== '' && <T tone="warn" role="status">{busy} You can still save.</T>}
      {(packs.length > 0 || packId !== '') && (
        <Select id="package" label="Package" value={packId} onPick={pickPack}
          options={[{ value: '', name: 'No package' }, ...(packId && !pack ? [{ value: packId, name: packName ?? '' }] : []), ...packs.map((p) => ({ value: p.id, name: `${p.name}, ${packageLine(p)}` }))]} />
      )}
      <Two>
        <Field id="guests" label="Guests" style={s.half} inputMode="numeric" value={f.guests} onChangeText={setGuests} />
        <Field id="price" label="Agreed price, $" style={s.half} inputMode="decimal" value={f.price} onChangeText={set('price')} />
      </Two>
      {!!offered && (
        <Check first choice checked={taxed} title={`Add ${percent(offered)} sales tax`} onChange={() => setTaxed(!taxed)}
          detail={taxed ? `The customer pays ${dollars(typed + jobTax({ price: typed, taxRate: offered }))}` : 'No tax on this job'} />
      )}
      {!!pack?.minGuests && Number(f.guests) > 0 && Number(f.guests) < pack.minGuests && <T small tone="warn">This package starts at {String(pack.minGuests)} guests.</T>}
      <ItemsField id="includes" label="What is included for this customer" value={includes} onChange={setIncludes} />
      <Two>
        <Field id="hours" label="Prep hours" style={s.half} inputMode="numeric" value={f.hours} onChangeText={set('hours')} />
        <Field id="minutes" label="Prep minutes" style={s.half} inputMode="numeric" value={f.minutes} onChangeText={set('minutes')} />
      </Two>
      <Field id="requests" label="What they asked for" multiline value={f.requests} onChangeText={set('requests')} />
      <Field id="place" label="Place" value={f.place} onChangeText={set('place')} />
      <Field id="phone" label="Phone" inputMode="tel" value={f.phone} onChangeText={set('phone')} />
      <Field id="email" label="Email" inputMode="email" autoCapitalize="none" value={f.email} onChangeText={set('email')} />
      <Chips label="Status" options={JOB_STATUSES} value={status} onPick={setStatus} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {job && !hasMoney && <Btn danger style={s.half} onPress={() => onDelete(job)}>Delete</Btn>}
        <Btn gold style={s.half} onPress={submit}>Save</Btn>
      </Two>
      {hasMoney && <T small tone="muted">This job has money recorded, so it can be cancelled but not deleted.</T>}
    </Sheet>
  )
}
