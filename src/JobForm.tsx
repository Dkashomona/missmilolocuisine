import { useState, type FormEvent } from 'react'
import type { Ctx } from './App'
import { newId } from './data/backend'
import { moneyInput, parseMoney } from './money'
import { JOB_STATUSES, type Job } from './types'
import { Chips, Sheet } from './ui'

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
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const hasMoney = job && ctx.rows.entries.some((e) => e.jobId === job.id)

  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    const whole = (s: string) => (s.trim() === '' ? 0 : /^\d+$/.test(s.trim()) ? Number(s) : NaN)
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
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <label className="field">Customer or event<input id="client" value={f.client} onChange={set('client')} /></label>
        <div className="two">
          <label className="field">Event day<input id="date" type="date" value={f.date} onChange={set('date')} /></label>
          <label className="field">Time<input id="time" type="time" value={f.time} onChange={set('time')} /></label>
          <label className="field">Guests<input id="guests" inputMode="numeric" value={f.guests} onChange={set('guests')} /></label>
          <label className="field">Agreed price, $<input id="price" inputMode="decimal" value={f.price} onChange={set('price')} /></label>
          <label className="field">Prep hours<input id="hours" inputMode="numeric" value={f.hours} onChange={set('hours')} /></label>
          <label className="field">Prep minutes<input id="minutes" inputMode="numeric" value={f.minutes} onChange={set('minutes')} /></label>
        </div>
        <label className="field">What they asked for<textarea id="requests" value={f.requests} onChange={set('requests')} /></label>
        <label className="field">Place<input id="place" value={f.place} onChange={set('place')} /></label>
        <label className="field">Phone<input id="phone" type="tel" value={f.phone} onChange={set('phone')} /></label>
        <Chips label="Status" options={JOB_STATUSES} value={status} onPick={setStatus} />
        {error && <p className="bad" role="alert">{error}</p>}
        <div className="actions">
          {job && !hasMoney && <button type="button" className="danger" onClick={() => onDelete(job)}>Delete</button>}
          <button className="primary">Save</button>
        </div>
        {hasMoney && <p className="muted small">This job has money recorded, so it can be cancelled but not deleted.</p>}
      </form>
    </Sheet>
  )
}
