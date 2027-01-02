import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Ctx } from '../App'
import { lastUnits, unitName, UNITS, type Unit } from '../dates'
import { exportCsv } from '../export'
import { dollars } from '../money'
import { canShare, saveFile, shareFile } from '../platform/share-file'
import { between, inside, salesByMethod, spendingBy, totals, type Totals } from '../reports'
import type { Entry } from '../types'
import { Bars, Btn, Card, color, Columns, Facts, Fold, Head, Row, Segments, T } from '../ui'
import { Bank } from './Bank'
import { Items } from './Items'

const SIDES = ['All', 'Food truck', 'Catering'] as const
const COUNT: Record<Unit, number> = { Day: 14, Week: 8, Month: 12, '3 months': 8, Year: 5 }
const BEFORE: Record<Unit, string> = { Day: 'Day before', Week: 'Week before', Month: 'Month before', '3 months': '3 months before', Year: 'Year before' }
/** Checked for contrast and colour blindness on the card. */
const SOLD = '#1fa37a'
const SPENT = '#5f86ea'
const gainOf = (t: Totals) => `${t.gain < 0 ? '−' : ''}${dollars(Math.abs(t.gain))}`

export function Reports({ bank, ...ctx }: Ctx & { bank?: 'see' | 'count' }) {
  const [page, setPage] = useState<'Reports' | 'Items' | 'Bank check'>(bank ? 'Bank check' : 'Reports')
  return (
    <>
      <Segments label="Page" options={ctx.admin ? ['Reports', 'Items', 'Bank check'] : ['Reports', 'Items']} value={page} onPick={setPage} />
      {ctx.admin && page === 'Bank check' ? <Bank {...ctx} start={bank === 'count'} /> : page === 'Items' ? <Items {...ctx} /> : <Evolution {...ctx} />}
    </>
  )
}

function Evolution({ rows, today, openList }: Ctx) {
  const [side, setSide] = useState<(typeof SIDES)[number]>('All')
  const [unit, setUnit] = useState<Unit>('Week')
  const [back, setBack] = useState(0)
  const [picked, setPicked] = useState<string>()
  const mine = side === 'All' ? rows.entries : rows.entries.filter((e) => e.side === (side === 'Catering' ? 'catering' : 'truck'))
  const count = COUNT[unit]
  // One extra at the start, so the first column also has something to compare with.
  const [before, ...units] = lastUnits(unit, today, count + 1, back).map((range) => ({ range, entries: between(mine, range), ...totals(between(mine, range)) }))
  const at = Math.max(0, units.findIndex((u) => u.range[0] === picked) >= 0 ? units.findIndex((u) => u.range[0] === picked) : units.length - 1)
  const now = units[at]
  const last = units[at - 1] ?? before
  const oldest = mine.reduce((min, e) => (e.date < min ? e.date : min), today)
  const store = new Map(rows.stores.map((x) => [x.id, x.name]))
  const storeName = (e: Entry) => (e.storeId && store.get(e.storeId)) || 'No store'
  const show = (title: string, pick: (e: Entry) => boolean, range = now.range) =>
    openList({ title: `${title}, ${unitName(unit, range)}`, pick: (e) => inside(e, range) && (side === 'All' || e.side === (side === 'Catering' ? 'catering' : 'truck')) && pick(e) })
  const [problem, setProblem] = useState('')
  const exportRows = async (kind: Entry['kind']) => {
    setProblem('')
    const name = `Miss Milolo ${side === 'All' ? '' : `${side.toLowerCase()} `}${kind === 'sale' ? 'sales' : 'expenses'} ${now.range[0]} to ${now.range[1]}.csv`
    const bytes = new TextEncoder().encode(exportCsv(kind, now.entries, rows.stores, rows.jobs))
    try { await (canShare(bytes, name) ? shareFile(bytes, name, '') : saveFile(bytes, name)) } catch { setProblem('The file could not be made on this device.') }
  }
  const move = (n: number) => { setBack(back + n); setPicked(undefined) }

  return (
    <>
      <T h1>Reports</T>
      <Columns
        left={<Segments label="Show" options={SIDES} value={side} onPick={setSide} />}
        right={<Segments label="By" small options={UNITS} value={unit} onPick={(u) => { setUnit(u); setBack(0); setPicked(undefined) }} />} />
      <Columns left={<>
      <Card>
        <Head>
          <T h2>Sold and spent</T>
          <View style={{ flexDirection: 'row', gap: 14 }}><Key name="Sold" fill={SOLD} /><Key name="Spent" fill={SPENT} /></View>
        </Head>
        <Chart units={units} unit={unit} at={at} onPick={(u) => setPicked(u)} />
        <Head>
          <Btn label="Earlier" disabled={units[0].range[0] <= oldest} onPress={() => move(count)}>‹ Earlier</Btn>
          <Btn label="Later" disabled={!back} onPress={() => move(-Math.min(count, back))}>Later ›</Btn>
        </Head>
      </Card>
      <Card title={unitName(unit, now.range)}>
        <Facts rows={[
          { name: now.gain < 0 ? 'Loss' : 'Gain', value: dollars(Math.abs(now.gain)), tone: now.gain < 0 ? 'danger' : 'good' },
          { name: 'Sold', value: dollars(now.sold), onPress: () => show('Sold', (e) => e.kind === 'sale') },
          { name: 'Spent', value: dollars(now.spent), onPress: () => show('Spent', (e) => e.kind === 'expense') },
          ...(now.tax ? [{ name: 'Tax collected, not in the gain', value: dollars(now.tax) }] : []),
          { name: `${BEFORE[unit]}, gain`, value: gainOf(last), onPress: () => show(side, () => true, last.range) },
        ]} />
        {now.range[1] >= today && unit !== 'Day' && <T small tone="muted">This {unit === '3 months' ? 'period' : unit.toLowerCase()} is not over yet.</T>}
      </Card>
      </>} right={<>
      <Fold title="Export" closed>
        <T small tone="muted">Makes a file for {unitName(unit, now.range)}{side === 'All' ? '' : `, ${side.toLowerCase()} only`}. It opens in Excel or Google Sheets.</T>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Btn style={{ flex: 1 }} disabled={!now.sold} label="Export sales" onPress={() => exportRows('sale')}>Sales</Btn>
          <Btn style={{ flex: 1 }} disabled={!now.spent} label="Export expenses" onPress={() => exportRows('expense')}>Expenses</Btn>
        </View>
        {problem !== '' && <T tone="danger" role="alert">{problem}</T>}
      </Fold>
      <Fold title="How customers paid">
        {now.sold ? <Bars rows={salesByMethod(now.entries)} format={dollars} onOpen={(m) => show(`${m} sales`, (e) => e.kind === 'sale' && e.method === m)} /> : <T tone="muted">No sales in this time.</T>}
      </Fold>
      <Fold title="What the money was spent on">
        {now.spent ? <Bars rows={spendingBy(now.entries, (e) => e.category ?? 'Other')} format={dollars} onOpen={(c) => show(c, (e) => e.kind === 'expense' && (e.category ?? 'Other') === c)} /> : <T tone="muted">Nothing spent in this time.</T>}
      </Fold>
      <Fold title="Where it was spent" closed>
        {now.spent ? <Bars rows={spendingBy(now.entries, storeName)} format={dollars} onOpen={(n) => show(n, (e) => e.kind === 'expense' && storeName(e) === n)} /> : <T tone="muted">Nothing spent in this time.</T>}
      </Fold>
      <Fold title="All the numbers" closed>
        {[...units].reverse().map((u, i) => (
          <Row key={u.range[0]} first={!i} title={unitName(unit, u.range)} onPress={() => show(side, () => true, u.range)} detail={`Sold ${dollars(u.sold)} · Spent ${dollars(u.spent)}`}
            right={<T num tone={u.gain < 0 ? 'danger' : undefined}>{gainOf(u)}</T>} />
        ))}
      </Fold>
      </>} />
    </>
  )
}

const Key = ({ name, fill }: { name: string; fill: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
    <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: fill }} /><T small tone="muted">{name}</T>
  </View>
)

/** A round number at or above the highest column. */
function ceiling(cents: number) {
  if (!cents) return 10_000
  const step = 10 ** Math.floor(Math.log10(cents))
  return [1, 2, 2.5, 5, 10].map((n) => n * step).find((n) => n >= cents)!
}
const tick = (cents: number) => {
  const d = cents / 100
  return d >= 10_000 ? `$${+(d / 1000).toFixed(1)}K` : `$${d.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

const HEIGHT = 180
function Chart({ units, unit, at, onPick }: { units: ({ range: [string, string] } & Totals)[]; unit: Unit; at: number; onPick: (from: string) => void }) {
  const top = ceiling(Math.max(...units.flatMap((u) => [u.sold, u.spent])))
  const skip = units.length > 8 ? 2 : 1
  const tall = (n: number) => (n ? Math.max(2, (n / top) * HEIGHT) : 0)
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ height: HEIGHT, justifyContent: 'space-between', width: 48, marginTop: 4 }}>
        {[top, top / 2, 0].map((n, i) => <T key={n} small tone="muted" style={{ fontSize: 12, lineHeight: 14, textAlign: 'right', marginTop: i ? 0 : -7, marginBottom: i === 2 ? -7 : 0 }}>{tick(n)}</T>)}
      </View>
      <View style={{ flex: 1, marginTop: 4 }}>
        {[0, 0.5, 1].map((n) => <View key={n} style={{ position: 'absolute', left: 0, right: 0, top: HEIGHT * n, height: 1, backgroundColor: color.line }} />)}
        <View style={{ flexDirection: 'row' }}>
          {units.map((u, i) => (
            <Pressable key={u.range[0]} accessibilityRole="button" accessibilityState={{ selected: i === at }} aria-pressed={i === at}
              accessibilityLabel={`${unitName(unit, u.range)}: sold ${dollars(u.sold)}, spent ${dollars(u.spent)}`} onPress={() => onPick(u.range[0])}
              style={(state) => ({ flex: 1, borderRadius: 6, backgroundColor: i === at ? color.picked : (state as { hovered?: boolean }).hovered ? color.soft : undefined })}>
              <View style={{ height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, paddingHorizontal: 1 }}>
                {[[u.sold, SOLD], [u.spent, SPENT]].map(([n, fill]) => (
                  <View key={fill} style={{ flex: 1, maxWidth: 20, height: tall(n as number), backgroundColor: fill as string, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                ))}
              </View>
              <View style={{ height: 24, justifyContent: 'center', alignItems: 'center' }}>
                {(units.length - 1 - i) % skip === 0 && (
                  <View style={{ width: 44, flexShrink: 0 }}>
                    <T center tone={i === at ? undefined : 'muted'} bold={i === at} style={{ fontSize: 12, lineHeight: 16 }}>{unitName(unit, u.range, true)}</T>
                  </View>
                )}
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}
