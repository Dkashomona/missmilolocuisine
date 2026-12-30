import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { CheckForm, MoveForm } from '../BankForms'
import { checkTotal, compareMoney, newestCheck, type Comparison } from '../bank'
import { fromDay, niceDay } from '../dates'
import { dollars } from '../money'
import { salesByMethod } from '../reports'
import { PLACES, type Check, type Entry, type Move, type Place } from '../types'
import { Btn, Card, Columns, Fold, Head, LineTools, LinkBtn, Open, Row, s, Select, Sheet, T, Two } from '../ui'

const day = (d: string) => fromDay(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const signed = (n: number) => `${n < 0 ? '−' : '+'}${dollars(Math.abs(n))}`

/** What should be there, what is there, and what explains the difference. Admin only. */
export function Bank({ rows, today, save, drop, openList, start }: Ctx & { start?: boolean }) {
  const [open, setOpen] = useState<{ check?: Check } | { move?: Move; start?: Move['dir'] } | { reason: string } | undefined>(start && !rows.checks.length ? { check: undefined } : undefined)
  const [from, setFrom] = useState('')
  const c = compareMoney(rows.entries, rows.moves, rows.checks, from)
  const checks = [...rows.checks].sort(newestCheck)
  const close = () => setOpen(undefined)
  const used = new Set(c?.entries.map((e) => e.id))
  const show = (title: string, kind?: Entry['kind']) => () => openList({ title, pick: (e) => used.has(e.id) && (!kind || e.kind === kind) })

  const moveRows = (list: Move[]) => [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).map((m, i) => (
    <View key={m.id} style={i > 0 && s.above}>
    <Row first title={m.reason} detail={[m.place && PLACES[m.place], niceDay(m.date, today), m.note, c && m.date > c.latest.date && 'counts from your next money count'].filter(Boolean).join(' · ')} onPress={() => setOpen({ move: m })}
      right={<T num tone={m.dir === 'in' ? 'good' : undefined}>{signed(m.dir === 'in' ? m.amount : -m.amount)}</T>} />
    <LineTools what={`${m.reason}, ${dollars(m.amount)}`} onEdit={() => setOpen({ move: m })} onDelete={() => drop('moves', m)} />
    </View>
  ))
  return (
    <>
      <Head><T h1>Bank check</T><Btn main onPress={() => setOpen({ check: undefined })}>Count money</Btn></Head>
      <Columns left={!c ? (
        <Card title="How much is in the bank?">
          <T tone="muted">Tap "Count money" and type what is in the bank and in cash today. The app then compares it with what Miss Milolo made, and shows if money is missing.</T>
          <Btn onPress={() => setOpen({ move: undefined, start: 'in' })}>Add other money</Btn>
        </Card>
      ) : (
        <>
          <Result c={c} today={today} onMade={show('What Miss Milolo made')} onCount={() => setOpen({ check: c.latest })}
            onClear={() => save('checks', { ...c.latest, fresh: true })} onBack={() => save('checks', { ...c.latest, fresh: undefined })} />
          <Two>
            <Btn style={s.half} onPress={() => setOpen({ move: undefined, start: 'in' })}>Add other money</Btn>
            <Btn style={s.half} onPress={() => setOpen({ move: undefined })}>Say where it went</Btn>
          </Two>
          {c.openings.length > 1 && (
            <Select id="opening" label="Compare from" value={c.opening?.id ?? ''} onPick={setFrom} options={c.openings.map((x) => ({ value: x.id, name: `Count of ${day(x.date)}, ${dollars(checkTotal(x))}` }))} />
          )}
        </>
      )} right={<>
        {c && (
          <Fold title="How this adds up">
            <Sum first name={c.opening ? `Counted on ${day(c.opening.date)}` : 'Started with (no earlier count)'} value={dollars(c.opening ? checkTotal(c.opening) : 0)} />
            <Sum name="Sold" value={signed(c.made.sold)} onPress={show('Sold', 'sale')} />
            <Sum name="Spent" value={signed(-c.made.spent)} onPress={show('Spent', 'expense')} />
            {c.moved.map(([reason, n]) => <Sum key={reason} name={reason} value={signed(n)} onPress={() => setOpen({ reason })} />)}
            <Sum bold name="Should be there" value={dollars(c.expected)} />
            {(Object.keys(PLACES) as Place[]).filter((p) => c.latest[p] > 0 || p === 'bank').map((p) => <Sum key={p} name={PLACES[p]} value={dollars(c.latest[p])} />)}
            <Sum bold name={`Really there, ${c.latest.date === today ? 'today' : day(c.latest.date)}`} value={dollars(c.found)} />
            {!c.opening && <T small tone="muted">With no earlier count, the app starts from $0 and uses every sale and expense typed in. For a better answer, count the money for an earlier day too.</T>}
          </Fold>
        )}
      {([['Other money that came in', 'in'], ['Where money went', 'out']] as const).map(([title, dir]) => {
        const list = rows.moves.filter((m) => m.dir === dir)
        return list.length > 0 && <Fold key={dir} title={title} note={dollars(list.reduce((n, m) => n + m.amount, 0))} closed>{moveRows(list)}</Fold>
      })}
      {checks.length > 0 && (
        <Fold title="Money counts" note={String(checks.length)} closed>
          {checks.map((x, i) => (
            <View key={x.id} style={i > 0 && s.above}>
            <Row first title={day(x.date)} detail={`${dollars(x.bank)} in the bank`} onPress={() => setOpen({ check: x })} right={<T num>{dollars(checkTotal(x))}</T>} />
            <LineTools what={`count of ${day(x.date)}, ${dollars(checkTotal(x))}`} onEdit={() => setOpen({ check: x })} onDelete={() => drop('checks', x)} />
            </View>
          ))}
        </Fold>
      )}
      </>} />
      {open && 'reason' in open && c && (
        <Sheet title={open.reason} onClose={close}><View>{moveRows(c.moves.filter((m) => m.reason === open.reason))}</View></Sheet>
      )}
      {open && 'check' in open && (
        <CheckForm check={open.check} today={today} onClose={close} onSave={(x) => { save('checks', x); close() }} onDelete={(x) => { drop('checks', x); close() }} />
      )}
      {open && 'move' in open && (
        <MoveForm move={open.move} start={open.start} moves={rows.moves} hidden={rows.reasons[0]?.hidden ?? []} today={today} onClose={close}
          onHide={(hidden) => save('reasons', { id: 'main', hidden }, true)} onSave={(list) => { list.forEach((x) => save('moves', x)); close() }} onDelete={(x) => { drop('moves', x); close() }} />
      )}
    </>
  )
}

const Sum = ({ name, value, bold, first, onPress }: { name: string; value: string; bold?: boolean; first?: boolean; onPress?: () => void }) => (
  <Open label={`${name}, ${value}`} onPress={onPress} style={[s.between, !first && s.above, { paddingTop: first ? 0 : 8 }]}>
    <T bold={bold} style={{ flex: 1 }}>{name}{onPress && <T tone="main"> ›</T>}</T><T num style={!bold && { fontWeight: '500' }}>{value}</T>
  </Open>
)

function Result({ c, today, onMade, onCount, onClear, onBack }: { c: Comparison; today: string; onMade: () => void; onCount: () => void; onClear: () => void; onBack: () => void }) {
  const since = c.opening ? `since ${day(c.opening.date)}` : 'from everything typed in'
  const title = c.missing > 0 ? 'Missing' : c.missing < 0 ? 'More than expected' : 'Nothing is missing'
  return (
    <Card>
      <View>
        <T tone="muted">{title}</T>
        {c.missing !== 0 && <T num id="missing" tone={c.missing > 0 ? 'danger' : 'warn'} style={{ fontSize: 34, lineHeight: 42, fontWeight: '800' }}>{dollars(Math.abs(c.missing))}</T>}
        <T small tone="muted">Counted {c.latest.date === today ? 'today' : day(c.latest.date)}</T>
      </View>
      {c.missing !== 0 && (
        <LineTools what={title.toLowerCase()} onEdit={onCount} onDelete={onClear}
          ask={`Clear this ${dollars(Math.abs(c.missing))}? The app then starts again from this count. Your sales, expenses and counts stay.`} />
      )}
      {c.latest.fresh && <LinkBtn onPress={onBack}>Cleared here. Compare with older counts again</LinkBtn>}
      <Two>
        <Fact name={`Miss Milolo made ${since}`} value={`${c.made.gain < 0 ? '−' : ''}${dollars(Math.abs(c.made.gain))}`} onPress={onMade} />
        <Fact name="In the bank" value={dollars(c.latest.bank)} onPress={onCount} />
      </Two>
      <Two>
        <Fact name="Should be there in all" value={`${c.expected < 0 ? '−' : ''}${dollars(Math.abs(c.expected))}`} />
        <Fact name="Really there, with cash and apps" value={dollars(c.found)} onPress={onCount} />
      </Two>
      <Clues c={c} />
    </Card>
  )
}
const Fact = ({ name, value, onPress }: { name: string; value: string; onPress?: () => void }) => (
  <Open label={`${name}, ${value}`} onPress={onPress} style={[s.half, { justifyContent: 'space-between' }]}><T small tone="muted">{name}{onPress && <T small tone="main"> ›</T>}</T><T num>{value}</T></Open>
)

/** The records cannot say who took money, so these are only places to look. */
function Clues({ c }: { c: Comparison }) {
  const clues: string[] = []
  if (c.missing > 0) {
    const sold = new Map(salesByMethod(c.entries))
    const apps = (sold.get('DoorDash') ?? 0) + (sold.get('Square') ?? 0)
    const fees = c.moved.some(([reason]) => reason === 'App fees')
    if (apps) clues.push(`DoorDash and Square keep a fee on the ${dollars(apps)} you sold there. ${fees ? 'Check that all the fees are typed in.' : 'No fees are typed in yet.'}`)
    if (apps && !c.latest.waiting) clues.push('DoorDash and Square pay a few days later. No money on its way is typed in.')
    for (const [method, place] of [['Cash', 'cash'], ['Cash App', 'cashApp'], ['Venmo', 'venmo']] as const) {
      const n = sold.get(method)
      if (n && !c.latest[place]) clues.push(`You sold ${dollars(n)} in ${method}, and the count says $0 there. Was it all moved to the bank?`)
    }
    clues.push('Look for a purchase or money taken for home that was not typed in.')
  } else if (c.missing < 0) clues.push('Look for a sale that was not typed in.', 'If it came from somewhere else, tap "Add other money" and type the source.')
  if (!clues.length) return null
  return (
    <View style={[s.above, { paddingTop: 10, gap: 6 }]}>
      <T bold>Where to look</T>
      {clues.map((x) => <T key={x} small>• {x}</T>)}
    </View>
  )
}
