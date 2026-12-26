import { useState, type FormEvent } from 'react'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { addDays, niceDay, niceMinutes, niceTime, prepStart } from '../dates'
import { dollars } from '../money'
import { jobMoney } from '../reports'
import type { Job } from '../types'
import { EntryList } from './EntryList'

export function JobPage({ job, onBack, ...ctx }: Ctx & { job: Job; onBack: () => void }) {
  const { rows, today, save, openEntry, openJob } = ctx
  const m = jobMoney(job, rows.entries)
  const entries = rows.entries.filter((e) => e.jobId === job.id)
  const start = job.time && job.prepMinutes ? prepStart(job.date, job.time, job.prepMinutes) : undefined
  const [text, setText] = useState('')
  const [day, setDay] = useState(addDays(job.date, -1))

  const addReminder = (ev: FormEvent) => {
    ev.preventDefault()
    if (!text.trim() || !day) return
    save('jobs', { ...job, reminders: [...job.reminders, { id: newId(), text: text.trim(), date: day, done: false }] })
    setText('')
  }
  const facts: [string, string | undefined][] = [
    ['When', niceDay(job.date, today) + (job.time ? `, ${niceTime(job.time)}` : '')],
    ['Guests', String(job.guests)],
    ['Prep time', niceMinutes(job.prepMinutes)],
    ['Start prep', start && `${niceDay(start.day, today)}, ${niceTime(start.time)}`],
    ['Place', job.place],
    ['Phone', job.phone],
  ]

  return (
    <>
      <div className="head">
        <button onClick={onBack}>All jobs</button>
        <button onClick={() => openJob(job)}>Change</button>
      </div>
      <div><h1 className="wrap">{job.client}</h1><p style={{ marginTop: 6 }}><span className="pill">{job.status}</span></p></div>
      <section className="card">
        <h2>Money</h2>
        <dl className="facts">
          <div><dt>{m.gain < 0 ? 'Loss so far' : 'Gain so far'}</dt><dd className={`num ${m.gain < 0 ? 'bad' : 'good'}`}>{dollars(Math.abs(m.gain))}</dd></div>
          <div><dt>Received</dt><dd className="num">{dollars(m.sold)}</dd></div>
          <div><dt>Spent</dt><dd className="num">{dollars(m.spent)}</dd></div>
          <div><dt>Agreed price</dt><dd className="num">{job.price ? dollars(job.price) : 'Not set'}</dd></div>
          {m.owed > 0 && <div><dt>Still to receive</dt><dd className="num warn">{dollars(m.owed)}</dd></div>}
        </dl>
        <div className="two">
          <button className="primary" onClick={() => openEntry({ kind: 'sale', side: 'catering', jobId: job.id })}>Add payment</button>
          <button className="primary" onClick={() => openEntry({ kind: 'expense', side: 'catering', jobId: job.id })}>Add expense</button>
        </div>
        {entries.length > 0 && <EntryList entries={entries} {...ctx} />}
      </section>
      <section className="card">
        <h2>Event</h2>
        <dl className="facts">
          {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="wrap">{v}</dd></div>)}
        </dl>
      </section>
      <section className="card"><h2>What they asked for</h2><p className={`wrap ${job.requests ? '' : 'muted'}`}>{job.requests ?? 'Nothing written yet.'}</p></section>
      <section className="card">
        <h2>Reminders</h2>
        <ul className="rows">
          {[...job.reminders].sort((a, b) => a.date.localeCompare(b.date)).map((r) => (
            <li key={r.id}>
              <label className="check">
                <input type="checkbox" checked={r.done} onChange={() => save('jobs', {
                  ...job, reminders: job.reminders.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)),
                })} />
                <span>{r.text}<br /><span className="muted small">{niceDay(r.date, today)}</span></span>
              </label>
            </li>
          ))}
        </ul>
        <form onSubmit={addReminder} style={{ display: 'grid', gap: 8 }}>
          <label className="field">New reminder<input id="reminder" value={text} onChange={(e) => setText(e.target.value)} /></label>
          <div className="inline">
            <input id="reminder-day" type="date" aria-label="Reminder day" value={day} onChange={(e) => setDay(e.target.value)} />
            <button disabled={!text.trim() || !day}>Add</button>
          </div>
        </form>
      </section>
    </>
  )
}
