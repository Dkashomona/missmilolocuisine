import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { newestFirst } from '../reports'
import type { Entry } from '../types'

export function EntryList({ entries, rows, today, openEntry }: Pick<Ctx, 'rows' | 'today' | 'openEntry'> & { entries: Entry[] }) {
  const store = new Map(rows.stores.map((s) => [s.id, s.name]))
  return (
    <ul className="rows">
      {[...entries].sort(newestFirst).map((e) => (
        <li key={e.id}>
          <button className="row" onClick={() => openEntry(e)}>
            <span>
              <b>{e.kind === 'sale' ? `${e.method} sale` : (e.storeId && store.get(e.storeId)) || e.category}</b>
              <span className="muted small">
                {[niceDay(e.date, today), e.kind === 'expense' && e.method, e.note, e.photo && 'Receipt'].filter(Boolean).join(' · ')}
              </span>
            </span>
            <span className={`num ${e.kind === 'sale' ? 'good' : ''}`}>{e.kind === 'sale' ? '+' : '−'}{dollars(e.amount)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
