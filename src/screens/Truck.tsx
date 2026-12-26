import { useState } from 'react'
import type { Ctx } from '../App'
import { PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, totals } from '../reports'
import { Segments } from '../ui'
import { EntryList } from './EntryList'

export function Truck(ctx: Ctx) {
  const [period, setPeriod] = useState<Period>('Week')
  const entries = between(ctx.rows.entries.filter((e) => e.side === 'truck'), periodRange(period, ctx.today))
  const t = totals(entries)
  return (
    <>
      <h1>Food truck</h1>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <section className="card">
        <dl className="facts">
          <div><dt>{t.gain < 0 ? 'Loss' : 'Gain'}</dt><dd className={`num ${t.gain < 0 ? 'bad' : 'good'}`}>{dollars(Math.abs(t.gain))}</dd></div>
          <div><dt>Sold</dt><dd className="num">{dollars(t.sold)}</dd></div>
          <div><dt>Spent</dt><dd className="num">{dollars(t.spent)}</dd></div>
        </dl>
        <div className="two">
          <button className="primary" onClick={() => ctx.openEntry({ kind: 'sale', side: 'truck' })}>Add sale</button>
          <button className="primary" onClick={() => ctx.openEntry({ kind: 'expense', side: 'truck' })}>Add expense</button>
        </div>
      </section>
      <section className="card">
        <h2>Sales and expenses</h2>
        {entries.length ? <EntryList entries={entries} {...ctx} /> : <p className="muted">Nothing recorded in this period.</p>}
      </section>
    </>
  )
}
