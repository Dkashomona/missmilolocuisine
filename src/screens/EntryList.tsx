import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { newestFirst } from '../reports'
import type { Entry } from '../types'
import { Row, T } from '../ui'

export function EntryList({ entries, rows, today, openEntry }: Pick<Ctx, 'rows' | 'today' | 'openEntry'> & { entries: Entry[] }) {
  const store = new Map(rows.stores.map((s) => [s.id, s.name]))
  const job = new Map(rows.jobs.map((j) => [j.id, j.client]))
  // On the page of one job, its name on every line says nothing new.
  const several = new Set(entries.map((e) => e.jobId)).size > 1
  return [...entries].sort(newestFirst).map((e, i) => (
    <Row key={e.id} first={!i} onPress={() => openEntry(e)}
      title={e.kind === 'sale' ? `${e.method} sale` : (e.storeId && store.get(e.storeId)) || e.category || 'Expense'}
      detail={[niceDay(e.date, today), e.kind === 'expense' && e.method, several && e.jobId && job.get(e.jobId), e.note, e.photo && 'Receipt'].filter(Boolean).join(' · ')}
      right={<T num tone={e.kind === 'sale' ? 'good' : undefined}>{e.kind === 'sale' ? '+' : '−'}{dollars(e.amount)}</T>} />
  ))
}
