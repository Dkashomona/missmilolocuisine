import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { newestFirst } from '../reports'
import type { Entry } from '../types'
import { color, Drawing, Row, s, Sure, T, type Icon } from '../ui'

export function EntryList({ entries, rows, today, openEntry, dropEntry }: Pick<Ctx, 'rows' | 'today' | 'openEntry' | 'dropEntry'> & { entries: Entry[] }) {
  const [sure, setSure] = useState('')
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
        {sure === e.id ? <View style={{ paddingBottom: 10 }}><Sure onNo={() => setSure('')} onYes={() => { setSure(''); dropEntry(e) }} /></View> : (
          <View style={{ flexDirection: 'row', gap: 18, marginTop: -6 }}>
            <Small icon="edit" ink={color.main} label={`Edit ${what}`} onPress={() => openEntry(e)}>Edit</Small>
            <Small icon="trash" ink={color.danger} label={`Delete ${what}`} onPress={() => setSure(e.id)}>Delete</Small>
          </View>
        )}
      </View>
    )
  })
}

const Small = ({ icon, ink, label, onPress, children }: { icon: Icon; ink: string; label: string; onPress: () => void; children: string }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
    <Drawing icon={icon} ink={ink} size={16} /><T small bold style={{ color: ink }}>{children}</T>
  </Pressable>
)
