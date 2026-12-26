import { useState } from 'react'
import type { Ctx } from '../App'
import { PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, inside, totals } from '../reports'
import type { Entry } from '../types'
import { Btn, Card, Facts, Fold, s, Segments, T, Two } from '../ui'
import { EntryList } from './EntryList'

export function Truck(ctx: Ctx) {
  const [period, setPeriod] = useState<Period>('Week')
  const entries = between(ctx.rows.entries.filter((e) => e.side === 'truck'), periodRange(period, ctx.today))
  const t = totals(entries)
  const show = (title: string, kind: Entry['kind']) => () =>
    ctx.openList({ title, pick: (e) => e.side === 'truck' && e.kind === kind && inside(e, periodRange(period, ctx.today)) })
  return (
    <>
      <T h1>Food truck</T>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <Card>
        <Facts rows={[
          { name: t.gain < 0 ? 'Loss' : 'Gain', value: dollars(Math.abs(t.gain)), tone: t.gain < 0 ? 'danger' : 'good' },
          { name: 'Sold', value: dollars(t.sold), onPress: show('Food truck sales', 'sale') },
          { name: 'Spent', value: dollars(t.spent), onPress: show('Food truck expenses', 'expense') },
        ]} />
        <Two>
          <Btn gold style={s.half} onPress={() => ctx.openEntry({ kind: 'sale', side: 'truck' })}>Add sale</Btn>
          <Btn gold style={s.half} onPress={() => ctx.openEntry({ kind: 'expense', side: 'truck' })}>Add expense</Btn>
        </Two>
      </Card>
      <Fold title="Sales and expenses" note={String(entries.length)}>
        {entries.length ? <EntryList entries={entries} {...ctx} /> : <T tone="muted">Nothing recorded in this period.</T>}
      </Fold>
    </>
  )
}
