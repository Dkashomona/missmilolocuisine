import { View } from 'react-native'
import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { newestFirst } from '../reports'
import type { Entry } from '../types'
import { LineTools, Row, s, T } from '../ui'

export function EntryList({ entries, rows, today, openEntry, dropEntry }: Pick<Ctx, 'rows' | 'today' | 'openEntry' | 'dropEntry'> & { entries: Entry[] }) {
  const store = new Map(rows.stores.map((s) => [s.id, s.name]))
  const job = new Map(rows.jobs.map((j) => [j.id, j.client]))
  // On the page of one job, its name on every line says nothing new.
  const several = new Set(entries.map((e) => e.jobId)).size > 1
  return [...entries].sort(newestFirst).map((e, i) => {
    const title = e.kind === 'sale' ? `${e.method} ${e.side === 'catering' ? 'payment' : 'sale'}` : (e.storeId && store.get(e.storeId)) || e.category || 'Expense'
    const what = `${title}, ${dollars(e.amount)}`
    return (
      <View key={e.id} style={i > 0 && s.above}>
        <Row first onPress={() => openEntry(e)} title={title}
          detail={[niceDay(e.date, today), e.kind === 'expense' && e.method, several && e.jobId && job.get(e.jobId), e.note, e.photo && 'Receipt'].filter(Boolean).join(' · ')}
          right={<T num tone={e.kind === 'sale' ? 'good' : undefined}>{e.kind === 'sale' ? '+' : '−'}{dollars(e.amount)}</T>} />
        <LineTools what={what} onEdit={() => openEntry(e)} onDelete={() => dropEntry(e)} />
      </View>
    )
  })
}
