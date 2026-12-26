import { useState } from 'react'
import type { Ctx } from './App'
import { newId } from './data/backend'
import { moneyInput, parseMoney } from './money'
import { DateInput } from './platform/DateInput'
import { JOB_STATUSES, type Job } from './types'
import { Btn, Chips, Field, Labeled, s, Sheet, T, Two } from './ui'

export function JobForm({ ctx, job, onClose, onSave, onDelete }: {
  ctx: Ctx; job?: Job; onClose: () => void; onSave: (j: Job) => void; onDelete: (j: Job) => void
}) {
  const [f, setF] = useState({
    client: job?.client ?? '', phone: job?.phone ?? '', date: job?.date ?? '', time: job?.time ?? '', place: job?.place ?? '',
    guests: job?.guests ? String(job.guests) : '', requests: job?.requests ?? '', price: moneyInput(job?.price ?? 0),
    hours: job ? String(Math.floor(job.prepMinutes / 60)) : '', minutes: job ? String(job.prepMinutes % 60) : '',
  })
  const [status, setStatus] = useState(job?.status ?? 'Asking')
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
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
      id: job?.id ?? newId(), client: f.client.trim(), phone: f.phone.trim() || undefined, date: f.date,
      time: f.time || undefined, place: f.place.trim() || undefined, guests, requests: f.requests.trim() || undefined,
      prepMinutes: hours * 60 + minutes, price, status, reminders: job?.reminders ?? [],
    })
  }

  return (
    <Sheet title={job ? 'Change catering job' : 'New catering job'} onClose={onClose}>
      <Field id="client" label="Customer or event" value={f.client} onChangeText={set('client')} />
      <Two>
        <Labeled label="Event day" style={s.half}><DateInput id="date" label="Event day" value={f.date} onChange={set('date')} /></Labeled>
        <Labeled label="Time" style={s.half}><DateInput id="time" label="Time" mode="time" value={f.time} onChange={set('time')} /></Labeled>
      </Two>
      <Two>
        <Field id="guests" label="Guests" style={s.half} inputMode="numeric" value={f.guests} onChangeText={set('guests')} />
        <Field id="price" label="Agreed price, $" style={s.half} inputMode="decimal" value={f.price} onChangeText={set('price')} />
      </Two>
      <Two>
        <Field id="hours" label="Prep hours" style={s.half} inputMode="numeric" value={f.hours} onChangeText={set('hours')} />
        <Field id="minutes" label="Prep minutes" style={s.half} inputMode="numeric" value={f.minutes} onChangeText={set('minutes')} />
      </Two>
      <Field id="requests" label="What they asked for" multiline value={f.requests} onChangeText={set('requests')} />
      <Field id="place" label="Place" value={f.place} onChangeText={set('place')} />
      <Field id="phone" label="Phone" inputMode="tel" value={f.phone} onChangeText={set('phone')} />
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
