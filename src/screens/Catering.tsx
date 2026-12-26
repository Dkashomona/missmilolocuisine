import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { jobMoney } from '../reports'
import type { Job } from '../types'

export function Catering({ rows, today, openJob, goJob }: Ctx) {
  const coming = rows.jobs.filter((j) => j.date >= today && j.status !== 'Cancelled' && j.status !== 'Done').sort((a, b) => a.date.localeCompare(b.date))
  const rest = rows.jobs.filter((j) => !coming.includes(j)).sort((a, b) => b.date.localeCompare(a.date))
  const list = (jobs: Job[]) => (
    <ul className="rows">
      {jobs.map((j) => {
        const m = jobMoney(j, rows.entries)
        return (
          <li key={j.id}>
            <button className="row" onClick={() => goJob(j.id)}>
              <span>
                <b>{j.client}</b>
                <span className="muted small">{niceDay(j.date, today)} · {j.guests} guests · {j.status}</span>
              </span>
              <span style={{ textAlign: 'right' }}>
                <span className={`num ${m.gain < 0 ? 'bad' : 'good'}`}>{dollars(Math.abs(m.gain))}</span><br />
                <span className="muted small">{m.gain < 0 ? 'loss' : 'gain'}{j.status === 'Done' ? '' : ' so far'}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
  return (
    <>
      <div className="head"><h1>Catering</h1><button className="primary" onClick={() => openJob()}>New job</button></div>
      {!rows.jobs.length && (
        <section className="card empty"><h2>No catering jobs yet</h2><p className="muted">Add one with the guests, what they asked for, and the prep time.</p></section>
      )}
      {coming.length > 0 && <section className="card"><h2>Coming up</h2>{list(coming)}</section>}
      {rest.length > 0 && <section className="card"><h2>Past and cancelled</h2>{list(rest)}</section>}
    </>
  )
}
