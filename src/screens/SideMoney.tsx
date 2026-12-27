import { useState } from 'react'
import type { Ctx } from '../App'
import { PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, inside, totals } from '../reports'
import type { Entry, Side } from '../types'
import { Btn, Card, Columns, Facts, Fold, s, Segments, T, Two } from '../ui'
import { EntryList } from './EntryList'

const WORDS = {
  truck: { name: 'Food truck', came: 'Sold', add: 'Add sale', sales: 'sales', list: 'Sales and expenses', start: 'Week' },
  // A caterer is paid a few times a month, so a week is often empty.
  catering: { name: 'Catering', came: 'Received', add: 'Add payment', sales: 'payments', list: 'Payments and expenses', start: 'Month' },
} as const

/** What one side of the business made and spent, with the buttons to add to it. `split` puts the list next to it on a laptop. */
export function SideMoney({ side, ctx, split }: { side: Side; ctx: Ctx; split?: boolean }) {
  const words = WORDS[side]
  const [period, setPeriod] = useState<Period>(words.start)
  const range = periodRange(period, ctx.today)
  const entries = between(ctx.rows.entries.filter((e) => e.side === side), range)
  const t = totals(entries)
  const show = (title: string, kind: Entry['kind']) => () =>
    ctx.openList({ title: `${words.name} ${title}`, pick: (e) => e.side === side && e.kind === kind && inside(e, range) })
  const money = (
    <>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <Card>
        <Facts rows={[
          { name: t.gain < 0 ? 'Loss' : 'Gain', value: dollars(Math.abs(t.gain)), tone: t.gain < 0 ? 'danger' : 'good' },
          { name: words.came, value: dollars(t.sold), onPress: show(words.sales, 'sale') },
          { name: 'Spent', value: dollars(t.spent), onPress: show('expenses', 'expense') },
        ]} />
        <Two>
          <Btn main style={s.half} onPress={() => ctx.openEntry({ kind: 'sale', side })}>{words.add}</Btn>
          <Btn main style={s.half} onPress={() => ctx.openEntry({ kind: 'expense', side })}>Add expense</Btn>
        </Two>
      </Card>
    </>
  )
  const list = (
      <Fold title={words.list} note={String(entries.length)} closed={side === 'catering'}>
        {entries.length ? <EntryList entries={entries} {...ctx} /> : <T tone="muted">Nothing recorded in this period.</T>}
      </Fold>
  )
  return split ? <Columns left={money} right={list} /> : <>{money}{list}</>
}
