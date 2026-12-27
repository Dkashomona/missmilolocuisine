import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from './App'
import { busyText, dayInfo } from './calendar'
import { DateInput, TimeInput } from './DateInput'
import { newId } from './data/backend'
import { fromItems, ItemsField, toItems } from './ItemsField'
import { fromLines, LinesField, toLines } from './LinesField'
import { SERVING, servingFee, sumLines, TRANSPORT } from './menu'
import { itemsOf, packageLine, packagePrice } from './messages'
import { dollars, moneyInput, parseMoney, parsePercent } from './money'
import { askDropJob, jobTax } from './reports'
import { JOB_STATUSES, type Job, type Line } from './types'
import { Actions, Check, Chips, Field, Flat, Labeled, s, Select, Sheet, T, Two } from './ui'

export function JobForm({ ctx, job, date, onClose, onSave, onDelete }: {
  ctx: Ctx; job?: Job; date?: string; onClose: () => void; onSave: (j: Job) => void; onDelete: (j: Job) => void
}) {
  const [f, setF] = useState({
    client: job?.client ?? '', phone: job?.phone ?? '', email: job?.email ?? '', date: job?.date ?? date ?? '', time: job?.time ?? '', place: job?.place ?? '',
    guests: job?.guests ? String(job.guests) : '', price: moneyInput(job ? job.price - sumLines(job.fees) : 0),
    hours: job ? String(Math.floor(job.prepMinutes / 60)) : '', minutes: job ? String(job.prepMinutes % 60) : '',
  })
  const [packId, setPackId] = useState(job?.packageId ?? '')
  // A new job starts with the tax of the business. An old job stays as it was.
  const business = ctx.rows.business.find((b) => b.id === 'main')
  const offered = job ? job.taxRate : business?.taxRate
  const [fees, setFees] = useState(() => toLines(job?.fees))
  const [taxed, setTaxed] = useState(!!offered)
  const [tax, setTax] = useState(offered ? String(offered / 100) : '')
  const [includes, setIncludes] = useState(() => toItems([job?.includes, job?.requests].filter(Boolean).join('\n')))
  const [status, setStatus] = useState(job?.status ?? 'Asking')
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
  const packs = ctx.rows.packages.filter((p) => p.active || p.id === packId).sort((a, b) => a.name.localeCompare(b.name))
  const pack = packs.find((p) => p.id === packId)
  // A job keeps the name it was saved with, also when the package is renamed or deleted.
  const packName = packId && packId === job?.packageId ? job.packageName : pack?.name
  const priceFor = (id: string, guests: string) => {
    const p = packs.find((x) => x.id === id)
    return p?.price ? moneyInput(packagePrice(p, Number(guests) || 0)) : ''
  }
  const pickPack = (id: string) => {
    setPackId(id)
    const p = packs.find((x) => x.id === id)
    if (!p) return
    // What was typed for this customer stays. Only the items of the package before make room.
    const before = itemsOf(pack?.includes)
    const own = includes.list.filter((x) => !before.includes(x) && !itemsOf(p.includes).includes(x))
    setIncludes({ list: [...itemsOf(p.includes), ...own], draft: includes.draft })
    setF({ ...f, price: priceFor(id, f.guests) })
  }
  // The price follows the guests until someone types their own price.
  const setGuests = (guests: string) => {
    // The serving fee follows the guests too, but an old job without one is left alone.
    const [was, now] = [servingFee(business, Number(f.guests)), servingFee(business, Number(guests))]
    const line = fees.list.find((l) => l.name === SERVING)
    if (was !== now && (line ? line.amount === was : !job && !was)) {
      const others = fees.list.filter((l) => l !== line)
      setFees({ ...fees, list: now ? [{ name: SERVING, amount: now }, ...others] : others })
    }
    setF({ ...f, guests, price: pack && (!f.price || f.price === priceFor(packId, f.guests)) ? priceFor(packId, guests) : f.price })
  }
  const taken = (day: string) => {
    const { state } = dayInfo(day, { ...ctx.rows, jobs: ctx.rows.jobs.filter((j) => j.id !== job?.id) })
    return state === 'Booked' || state === 'Not available' ? state.toLowerCase() : undefined
  }
  const rate = parsePercent(tax)
  const typed = (parseMoney(f.price) ?? 0) + sumLines(fromLines(fees) ?? fees.list)
  const has = (name: string) => fees.name === name || fees.list.some((l) => l.name === name)
  const serving = servingFee(business, Number(f.guests))
  const extras = (business?.extras ?? []).filter((x) => !has(x.name))
  /** Adds a line that has a price. One without a price waits in the fields for it. */
  const addLine = (l: Line) => {
    const list = fromLines(fees) ?? fees.list
    setFees(l.amount ? toLines([...list, l]) : { list, name: l.name, amount: '' })
  }
  const busy = f.date ? busyText(f.date, ctx.rows, job?.id) : ''

  const submit = () => {
    const whole = (n: string) => (n.trim() === '' ? 0 : /^\d+$/.test(n.trim()) ? Number(n) : NaN)
    const food = f.price.trim() ? parseMoney(f.price) : 0
    const more = fromLines(fees)
    const [guests, hours, minutes] = [whole(f.guests), whole(f.hours), whole(f.minutes)]
    if (!f.client.trim()) return setError('Type who the event is for.')
    if (!f.date) return setError('Pick the event day.')
    if (food === null) return setError('Type the price like 1200 or 1,200.50')
    if (!more) return setError('Check the name and price of the extra item or fee.')
    if ([guests, hours, minutes].some(Number.isNaN)) return setError('Guests and prep time must be whole numbers.')
    if (taxed && !rate) return setError('Type the tax like 6 or 6.25, or uncheck it.')
    onSave({
      id: job?.id ?? newId(), client: f.client.trim(), phone: f.phone.trim() || undefined, email: f.email.trim() || undefined, date: f.date,
      time: f.time || undefined, place: f.place.trim() || undefined, guests,
      packageId: packId || undefined, packageName: packName || undefined, includes: fromItems(includes),
      prepMinutes: hours * 60 + minutes, price: food + sumLines(more), fees: more.length ? more : undefined, taxRate: (taxed && rate) || undefined, status, reminders: job?.reminders ?? [],
    })
  }

  return (
    <Sheet title={job ? 'Change catering job' : 'New catering job'} sub={job?.client} onClose={onClose}
      foot={<Actions error={error} onCancel={onClose} onSave={submit} ask={job && askDropJob(job, ctx.rows.entries)} onDelete={job && (() => onDelete(job))} />}>
      <Field id="client" label="Customer or event" value={f.client} onChangeText={set('client')} />
      <Two>
        <Labeled label="Event day" style={s.half}><DateInput id="date" label="Event day" value={f.date} onChange={set('date')} mark={taken} /></Labeled>
        <Labeled label="Time" style={s.half}><TimeInput id="time" label="Time" value={f.time} onChange={set('time')} /></Labeled>
      </Two>
      {busy !== '' && <T tone="warn" role="status">{busy} You can still save.</T>}
      {(packs.length > 0 || packId !== '') && (
        <Select id="package" label="Package" value={packId} onPick={pickPack}
          options={[{ value: '', name: 'No package' }, ...(packId && !pack ? [{ value: packId, name: packName ?? '' }] : []), ...packs.map((p) => ({ value: p.id, name: `${p.name}, ${packageLine(p)}` }))]} />
      )}
      <ItemsField id="includes" label="What they asked for" value={includes} onChange={setIncludes} />
      <Two>
        <Field id="guests" label="Guests" style={s.half} inputMode="numeric" value={f.guests} onChangeText={setGuests} />
        <Field id="price" label="Price of the food, $" style={s.half} inputMode="decimal" value={f.price} onChangeText={set('price')} />
      </Two>
      {extras.length > 0 && (
        <Select id="extras" label="Extra items" value="" onPick={(name) => { const x = extras.find((e) => e.name === name); if (x) addLine(x) }}
          options={[{ value: '', name: 'Pick an extra item' }, ...extras.map((x) => ({ value: x.name, name: x.amount ? `${x.name}, ${dollars(x.amount)}` : x.name }))]} />
      )}
      <LinesField id="fee" label="Extra item or fee" hint="Type it, like Transportation fee" none="Included" value={fees} onChange={setFees} />
      {(!has(TRANSPORT) || (!!serving && !has(SERVING))) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {!!serving && !has(SERVING) && <Flat round onPress={() => addLine({ name: SERVING, amount: serving })}>{`${SERVING}, ${dollars(serving)}`}</Flat>}
          {!has(TRANSPORT) && <Flat round onPress={() => addLine({ name: TRANSPORT, amount: 0 })}>{TRANSPORT}</Flat>}
        </View>
      )}
      {!!typed && <View style={s.between}><T bold>Total before tax</T><T num id="job-total">{dollars(typed)}</T></View>}
      <Two>
        <View style={s.half}>
          <Check first choice checked={taxed} title="Sales tax" detail={taxed ? 'Uncheck if tax exempt' : 'No tax on this job'} onChange={() => setTaxed(!taxed)} />
        </View>
        {taxed && <Field id="tax" label="Tax, %" style={s.half} inputMode="decimal" value={tax} onChangeText={setTax} />}
      </Two>
      {taxed && !!typed && !!rate && <T small tone="muted">{`The customer pays ${dollars(typed + jobTax({ price: typed, taxRate: rate }))} with tax.`}</T>}
      {!!pack?.minGuests && Number(f.guests) > 0 && Number(f.guests) < pack.minGuests && <T small tone="warn">This package starts at {String(pack.minGuests)} guests.</T>}
      <Two>
        <Field id="hours" label="Prep hours" style={s.half} inputMode="numeric" value={f.hours} onChangeText={set('hours')} />
        <Field id="minutes" label="Prep minutes" style={s.half} inputMode="numeric" value={f.minutes} onChangeText={set('minutes')} />
      </Two>
      <Field id="place" label="Place" value={f.place} onChangeText={set('place')} />
      <Field id="phone" label="Phone" inputMode="tel" value={f.phone} onChangeText={set('phone')} />
      <Field id="email" label="Email" inputMode="email" autoCapitalize="none" value={f.email} onChangeText={set('email')} />
      <Chips label="Status" options={JOB_STATUSES} value={status} onPick={setStatus} />
    </Sheet>
  )
}
