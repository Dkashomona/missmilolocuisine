import { useMemo, useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { addDays, niceDay } from '../dates'
import { bought, EACH, howMuch, itemReport, itemsCsv, storeReport, tips, type Item, type StoreItems } from '../items'
import { dollars } from '../money'
import { canShare, saveFile, shareFile } from '../platform/share-file'
import { Btn, Card, Columns, Facts, Field, Flat, Pill, Row, s, Segments, Sheet, T } from '../ui'
import { WordField } from '../WordField'

const SPANS = { '30 days': 30, '90 days': 90, '1 year': 365, All: 0 } as const
type Span = keyof typeof SPANS
const PAGE = 40

/** What was bought, at which store, and where it costs less. */
export function Items(ctx: Ctx) {
  const { rows, today } = ctx
  const [span, setSpan] = useState<Span>('90 days')
  const [by, setBy] = useState<'By item' | 'By store'>('By item')
  const [find, setFind] = useState('')
  const [count, setCount] = useState(PAGE)
  const [item, setItem] = useState<string>()
  const [place, setPlace] = useState<string>()
  const [problem, setProblem] = useState('')
  const business = rows.business.find((b) => b.id === 'main')
  const { all, items, stores, spent, from } = useMemo(() => {
    const from = SPANS[span] ? addDays(today, 1 - SPANS[span]) : ''
    const entries = rows.entries.filter((e) => e.kind === 'expense' && e.date >= from && e.date <= today)
    const list = bought(entries, business?.itemNames)
    return { all: list, items: itemReport(list), stores: storeReport(entries, list), spent: entries.reduce((n, e) => n + e.amount, 0), from }
  }, [rows.entries, business?.itemNames, span, today])
  const names = new Map(rows.stores.map((x) => [x.id, x.name]))
  const storeName = (id: string) => names.get(id) ?? 'No store'
  const listed = items.reduce((n, i) => n + i.spent, 0)
  const over = items.reduce((n, i) => n + i.over, 0)
  const smart = tips(items, storeName, dollars)
  const words = find.trim().toLowerCase()
  const shown = items.filter((i) => !words || i.name.toLowerCase().includes(words) || i.list.some((b) => b.line.name.toLowerCase().includes(words)))
  const open = items.find((i) => i.key === item)
  const store = stores.find((x) => x.storeId === place)

  const save = async () => {
    setProblem('')
    const name = `Miss Milolo items ${today}.csv`
    const bytes = new TextEncoder().encode(itemsCsv(all, rows.stores))
    try { await (canShare(bytes, name) ? shareFile(bytes, name, '') : saveFile(bytes, name)) } catch { setProblem('The file could not be made on this device.') }
  }
  const rename = (from: Item, to: string) => {
    // Every key that already led to this item follows it, so two items become one.
    const old = business?.itemNames ?? {}
    const own = new Set([...bought(rows.entries).filter((b) => (old[b.key] ? old[b.key] === from.name : b.key === from.key)).map((b) => b.key), ...Object.keys(old).filter((k) => old[k] === from.name)])
    ctx.save('business', { ...business, id: 'main', itemNames: { ...old, ...Object.fromEntries([...own].map((k) => [k, to])) } })
    setItem(undefined)
  }

  const row = (i: Item, n: number, press = () => setItem(i.key)) => {
    const newest = i.list[0]
    return (
      <Row key={i.key} first={!n} title={i.name} onPress={press} right={<><T num>{dollars(i.spent)}</T><T small tone="main">›</T></>}
        detail={[`${i.times === 1 ? 'Once' : `${i.times} times`}, last ${dollars(newest.amount)} at ${storeName(newest.storeId)}`, i.cheapest && `Lowest at ${storeName(i.cheapest.storeId)}, ${dollars(i.cheapest.price!)} ${EACH[i.unit]}`].filter(Boolean).join('\n')} />
    )
  }
  return (
    <>
      <T h1>Items and stores</T>
      <Segments small label="Time" options={Object.keys(SPANS) as Span[]} value={span} onPick={setSpan} />
      <Columns left={<>
        <Card>
          <Facts rows={[
            { name: 'Spent', value: dollars(spent) },
            { name: 'Known by item', value: dollars(listed) },
            ...(over > 0 ? [{ name: 'You could have saved', value: dollars(over), tone: 'good' as const }] : []),
          ]} />
          <T small tone="muted">{over > 0 ? 'By buying each item at the store with the lowest price. Brands can differ. ' : ''}{spent > listed && listed > 0 ? 'The rest is tax, or expenses saved without their items.' : ''}</T>
        </Card>
        {smart.length > 0 && (
          <Card title="Good to know">
            {smart.map((t, i) => (
              <Row key={`${t.key}${i}`} first={!i} title={t.text} right={<T bold tone={t.kind === 'up' ? 'danger' : 'good'}>{{ cheaper: '★', up: '▲', down: '▼' }[t.kind]}</T>} onPress={() => setItem(t.key)} />
            ))}
          </Card>
        )}
        {all.length > 0 && <Btn onPress={save}>Export the items</Btn>}
        {problem !== '' && <T tone="danger" role="alert">{problem}</T>}
      </>} right={<>
        <Segments label="List" options={['By item', 'By store']} value={by} onPick={setBy} />
        {!all.length && <Card title="No items in this time"><T tone="muted">Scan a receipt, or say what you bought, like "20 pounds of rice for 19 dollars at Walmart". Every item then shows here.</T></Card>}
        {by === 'By item' ? all.length > 0 && (
          <Card>
            {items.length > 6 && <Field id="find-item" label="Find an item" placeholder="Like rice" autoCorrect={false} value={find} onChangeText={setFind} />}
            <View>{shown.slice(0, count).map((i, n) => row(i, n))}</View>
            {!shown.length && <T tone="muted">Nothing found for “{find.trim()}”.</T>}
            {shown.length > count && <Btn onPress={() => setCount(count + PAGE)}>{`Show more, ${shown.length - count} left`}</Btn>}
          </Card>
        ) : stores.length > 0 && (
          <Card>
            <View>
              {stores.map((x, i) => (
                <Row key={x.storeId} first={!i} title={storeName(x.storeId)} onPress={() => setPlace(x.storeId)} right={<><T num>{dollars(x.spent)}</T><T small tone="main">›</T></>}
                  detail={`${x.visits === 1 ? '1 purchase' : `${x.visits} purchases`} · ${Math.round((x.spent / spent) * 100)}% of the money${x.items.length ? `\nMost on ${x.items.slice(0, 3).map((y) => y.name).join(', ')}` : ''}`} />
              ))}
            </View>
          </Card>
        )}
      </>} />
      {open && <ItemSheet key={open.key} item={open} ctx={ctx} storeName={storeName} names={items.map((i) => i.name).filter((n) => n !== open.name)} onRename={(to) => rename(open, to)} onClose={() => setItem(undefined)} />}
      {store && !open && <StoreSheet store={store} name={storeName(store.storeId)} row={row} today={today} onAll={() => { setPlace(undefined); ctx.openList({ title: storeName(store.storeId), pick: (e) => e.kind === 'expense' && e.date >= from && e.date <= today && (e.storeId ?? '') === store.storeId }) }} onClose={() => setPlace(undefined)} />}
    </>
  )
}

function ItemSheet({ item, ctx, storeName, names, onRename, onClose }: { item: Item; ctx: Ctx; storeName: (id: string) => string; names: string[]; onRename: (to: string) => void; onClose: () => void }) {
  const [name, setName] = useState<string>()
  const { unit } = item
  return (
    <Sheet title={item.name} sub={item.times === 1 ? 'Bought once' : `Bought ${item.times} times`} onClose={onClose}>
      <Facts rows={[
        { name: 'Spent', value: dollars(item.spent) },
        ...(item.qty ? [{ name: 'Bought in all', value: howMuch(item.qty, unit) }, { name: 'On average', value: `${dollars(item.list.filter((b) => b.unit === unit && b.amount).reduce((n, b) => n + b.amount, 0) / item.qty)} ${EACH[unit]}` }] : []),
      ]} />
      <View style={s.box}>
        <T bold>Last price at each store</T>
        <View>
          {item.stores.map((x, i) => (
            <Row key={x.storeId} first={!i} title={storeName(x.storeId)} detail={`${niceDay(x.date, ctx.today)}${x.was && x.price && Math.round(x.was) !== Math.round(x.price) ? `, before ${dollars(x.was)}` : ''}`}
              right={<><T num tone={x === item.cheapest ? 'good' : undefined}>{x.price ? `${dollars(x.price)} ${EACH[unit]}` : 'No price'}</T>{x === item.cheapest && <Pill>Lowest</Pill>}</>} />
          ))}
        </View>
        {unit === 'each' && item.stores.length > 1 && <T small tone="muted">The size is not on these receipts, so check that it is the same size before you compare.</T>}
      </View>
      <View>
        <T bold>Every time you bought it</T>
        {item.list.slice(0, 50).map((b, i) => (
          <Row key={i} first={!i} title={storeName(b.storeId)} detail={`${niceDay(b.entry.date, ctx.today)} · ${b.line.name}${b.unit === 'each' && b.qty === 1 ? '' : ` · ${howMuch(b.qty, b.unit)}`}`} right={<T num>{b.amount ? dollars(b.amount) : 'No price'}</T>}
            onPress={() => { onClose(); ctx.openEntry(b.entry) }} />
        ))}
      </View>
      {ctx.admin && (name === undefined ? <Flat icon="edit" onPress={() => setName(item.name)}>Change the name, or join two items</Flat> : (
        <View style={s.box}>
          <WordField id="item-name" label="Name of this item" placeholder="Like Rice" words={names} value={name} onChange={setName} />
          <T small tone="muted">Pick the name of another item to count both as one.</T>
          <Btn main disabled={!name.trim() || name.trim() === item.name} onPress={() => onRename(name.trim())}>Save the name</Btn>
        </View>
      ))}
    </Sheet>
  )
}

function StoreSheet({ store, name, row, today, onAll, onClose }: { store: StoreItems; name: string; row: (i: Item, n: number) => React.ReactNode; today: string; onAll: () => void; onClose: () => void }) {
  return (
    <Sheet title={name} sub="What you bought here" onClose={onClose}>
      <Facts rows={[{ name: 'Spent', value: dollars(store.spent) }, { name: 'Purchases', value: String(store.visits) }, { name: 'Last time', value: niceDay(store.last, today) }]} />
      {store.items.length ? <View>{store.items.map((i, n) => row(i, n))}</View> : <T tone="muted">No items yet. Scan the receipts from this store to see them here.</T>}
      {store.items.length > 0 && store.rest > 0 && <T small tone="muted">{dollars(store.rest)} more is tax, or purchases saved without their items.</T>}
      <Btn onPress={onAll}>See every purchase</Btn>
    </Sheet>
  )
}
