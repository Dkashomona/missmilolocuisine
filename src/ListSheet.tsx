import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from './App'
import { dollars } from './money'
import { newestFirst, totals } from './reports'
import { EntryList } from './screens/EntryList'
import type { Entry } from './types'
import { Btn, Facts, Sheet, T } from './ui'

export interface ListOf {
  title: string
  pick: (e: Entry) => boolean
  empty?: string
  action?: { name: string; run: () => void }
}
const PAGE = 50

/** Every sale and expense behind a number. Tapping one opens it with its receipt. */
export function ListSheet({ ctx, list, onClose }: { ctx: Ctx; list: ListOf; onClose: () => void }) {
  const [count, setCount] = useState(PAGE)
  const entries = ctx.rows.entries.filter(list.pick).sort(newestFirst)
  const t = totals(entries)
  return (
    <Sheet title={list.title} onClose={onClose}>
      {entries.length ? (
        <>
          <Facts rows={[
            ...(t.sold ? [{ name: 'Sold', value: dollars(t.sold) }] : []),
            ...(t.spent ? [{ name: 'Spent', value: dollars(t.spent) }] : []),
            ...(t.tax ? [{ name: 'Tax inside the sales', value: dollars(t.tax) }] : []),
            ...(t.sold && t.spent ? [{ name: t.gain < 0 ? 'Loss' : 'Gain', value: dollars(Math.abs(t.gain)), tone: t.gain < 0 ? 'danger' as const : 'good' as const }] : []),
          ]} />
          <View><EntryList {...ctx} entries={entries.slice(0, count)} /></View>
          {entries.length > count && <Btn onPress={() => setCount(count + PAGE)}>{`Show more, ${entries.length - count} left`}</Btn>}
        </>
      ) : <T tone="muted">{list.empty ?? 'Nothing here.'}</T>}
      {list.action && <Btn onPress={() => { onClose(); list.action?.run() }}>{list.action.name}</Btn>}
    </Sheet>
  )
}
