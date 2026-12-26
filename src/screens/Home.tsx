import { useState } from 'react'
import type { Ctx } from '../App'
import { addDays, niceDay, niceTime, PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, dueReminders, salesByMethod, totals } from '../reports'
import { Bars, Ring, Segments } from '../ui'

const WORDS: Record<Period, string> = { Today: 'today', Week: 'this week', Month: 'this month' }

export function Home({ rows, today, save, openEntry, goJob }: Ctx) {
  const [period, setPeriod] = useState<Period>('Week')
  const entries = between(rows.entries, periodRange(period, today))
  const all = totals(entries)
  const sides = [
    ['Food truck', totals(entries.filter((e) => e.side === 'truck'))],
    ['Catering', totals(entries.filter((e) => e.side === 'catering'))],
  ] as const
  const methods = salesByMethod(entries)
  const due = dueReminders(rows.jobs, addDays(today, 1))
  const next = rows.jobs
    .filter((j) => j.date >= today && (j.status === 'Booked' || j.status === 'Asking'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  return (
    <>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <section className="hero">
        <div>
          <p className="label">{all.gain < 0 ? 'Loss' : 'Gain'} {WORDS[period]}</p>
          <p className="big num">{dollars(Math.abs(all.gain))}</p>
          <dl>
            <div><dt style={{ '--dot': '#5fd38d' } as never}>Sold</dt><dd className="num">{dollars(all.sold)}</dd></div>
            <div><dt style={{ '--dot': '#ff5c9d' } as never}>Spent</dt><dd className="num">{dollars(all.spent)}</dd></div>
          </dl>
        </div>
        <Ring sold={all.sold} spent={all.spent} />
      </section>
      <div className="two">
        <button className="primary" onClick={() => openEntry({ kind: 'sale' })}>Add sale</button>
        <button className="primary" onClick={() => openEntry({ kind: 'expense' })}>Add expense</button>
      </div>
      {due.length > 0 && (
        <section className="card">
          <h2>Reminders</h2>
          <ul className="rows">
            {due.map(({ job, reminder }) => (
              <li key={reminder.id}>
                <label className="check">
                  <input type="checkbox" checked={false} onChange={() => save('jobs', {
                    ...job, reminders: job.reminders.map((r) => (r.id === reminder.id ? { ...r, done: true } : r)),
                  })} />
                  <span><b>{reminder.text}</b><br />
                    <span className={`small ${reminder.date < today ? 'bad' : 'muted'}`}>
                      {reminder.date < today ? 'Late, ' : ''}{niceDay(reminder.date, today)} · {job.client}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="two">
        {sides.map(([name, t]) => (
          <section className="card" key={name}>
            <h2>{name}</h2>
            <div>
              <p className="muted small">{t.gain < 0 ? 'Loss' : 'Gain'}</p>
              <p className={`num ${t.gain < 0 ? 'bad' : 'good'}`}><b>{dollars(Math.abs(t.gain))}</b></p>
            </div>
            <p className="muted small">Sold {dollars(t.sold)}<br />Spent {dollars(t.spent)}</p>
          </section>
        ))}
      </div>
      <section className="card">
        <h2>How customers paid {WORDS[period]}</h2>
        {methods.length ? <Bars rows={methods} format={dollars} /> : <p className="muted">No sales {WORDS[period]} yet.</p>}
      </section>
      <section className="card">
        <h2>Next catering jobs</h2>
        {next.length ? (
          <ul className="rows">
            {next.map((j) => (
              <li key={j.id}>
                <button className="row" onClick={() => goJob(j.id)}>
                  <span><b>{j.client}</b><span className="muted small">{niceDay(j.date, today)}{j.time && `, ${niceTime(j.time)}`} · {j.guests} guests</span></span>
                  <span className="pill">{j.status}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nothing booked yet.</p>}
      </section>
    </>
  )
}
