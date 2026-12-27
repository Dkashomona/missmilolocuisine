import { useRef, useState } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { newId } from './data/backend'
import { dollars, moneyInput, parseMoney } from './money'
import { DateInput } from './DateInput'
import { IN_REASONS, OUT_REASONS, PLACES, type Check, type Move, type Place } from './types'
import { Actions, Field, Flat, IconBtn, Labeled, s, Segments, Sheet, T } from './ui'
import { same, spelled, WordField, wordList } from './WordField'

const PLACE_KEYS = Object.keys(PLACES) as Place[]

export function CheckForm({ check, today, onClose, onSave, onDelete }: {
  check?: Check; today: string; onClose: () => void; onSave: (c: Check) => void; onDelete: (c: Check) => void
}) {
  const [date, setDate] = useState(check?.date ?? today)
  const [f, setF] = useState(() => Object.fromEntries(PLACE_KEYS.map((p) => [p, check ? moneyInput(check[p]) : ''])) as Record<Place, string>)
  const [error, setError] = useState('')

  const submit = () => {
    if (!date) return setError('Pick the day.')
    if (!f.bank.trim()) return setError('Type how much is in the bank. Type 0 if it is empty.')
    const amounts = {} as Record<Place, number>
    for (const p of PLACE_KEYS) {
      const cents = f[p].trim() ? parseMoney(f[p]) : 0
      if (cents === null) return setError(`Check the amount for "${PLACES[p]}".`)
      amounts[p] = cents
    }
    onSave({ id: check?.id ?? newId(), createdAt: check?.createdAt ?? Date.now(), fresh: check?.fresh, date, ...amounts })
  }
  return (
    <Sheet title={check ? 'Change money count' : 'Count the money'} onClose={onClose}
      foot={<Actions error={error} onCancel={onClose} onSave={submit} onDelete={check && (() => onDelete(check))} />}>
      <T small tone="muted">Type what is really there at the end of this day. Leave a line empty if there is nothing.</T>
      <Labeled label="Day"><DateInput id="check-day" label="Day" value={date} onChange={setDate} /></Labeled>
      {PLACE_KEYS.map((p) => (
        <Field key={p} id={`check-${p}`} label={`${PLACES[p]}, $`} inputMode="decimal" value={f[p]} onChangeText={(v) => setF({ ...f, [p]: v })} />
      ))}
    </Sheet>
  )
}

const DIRS = { 'Money went out': 'out', 'Money came in': 'in' } as const

interface Line { reason: string; amount: number }

/** Several reasons can be typed one after the other, like a list, and saved together. */
export function MoveForm({ move, moves, hidden, today, onClose, onSave, onDelete, onHide }: {
  move?: Move; moves: Move[]; hidden: string[]; today: string
  onClose: () => void; onSave: (list: Move[]) => void; onDelete: (m: Move) => void; onHide: (hidden: string[]) => void
}) {
  const [dir, setDir] = useState<keyof typeof DIRS>(move?.dir === 'in' ? 'Money came in' : 'Money went out')
  const [reason, setReason] = useState(move?.reason ?? '')
  const [amount, setAmount] = useState(moneyInput(move?.amount ?? 0))
  const [lines, setLines] = useState<Line[]>([])
  const [date, setDate] = useState(move?.date ?? today)
  const [note, setNote] = useState(move?.note ?? '')
  const [error, setError] = useState('')
  const field = useRef<TextInputInstance>(null)
  const money = useRef<TextInputInstance>(null)
  const out = DIRS[dir] === 'out'

  const used = moves.filter((m) => m.dir === DIRS[dir]).sort((a, b) => b.createdAt - a.createdAt).map((m) => m.reason)
  const known = wordList(used, out ? OUT_REASONS : IN_REASONS, hidden)
  const typed = reason.trim()

  /** Reads the two fields. The words are written as the first time, so one reason never becomes two. */
  const line = (): Line | undefined => {
    if (!typed) { setError(out ? 'Type where the money went.' : 'Type where the money came from.'); return }
    const cents = parseMoney(amount)
    if (!cents) { setError(`Type the amount for "${reason.trim()}", like 45.50`); return }
    return { reason: spelled(reason, [...known, ...used, ...lines.map((l) => l.reason)]), amount: cents }
  }
  const add = () => {
    const next = line()
    if (!next) return
    setError('')
    setLines([...lines, next])
    setReason('')
    setAmount('')
    field.current?.focus()
  }
  const submit = () => {
    if (!date) return setError('Pick the day.')
    const left = typed || amount.trim() || !lines.length ? line() : undefined
    if (!left && (typed || amount.trim() || !lines.length)) return
    const all = left ? [...lines, left] : lines
    const backAgain = hidden.filter((h) => !all.some((l) => same(l.reason, h)))
    if (backAgain.length !== hidden.length) onHide(backAgain)
    onSave(all.map((l, i) => ({
      id: move?.id ?? newId(), createdAt: move?.createdAt ?? Date.now() + i, dir: DIRS[dir], reason: l.reason, amount: l.amount, date, note: note.trim() || undefined,
    })))
  }
  return (
    <Sheet title={move ? 'Edit where money went' : 'Say where money went'} sub="Not a sale and not a business expense" onClose={onClose}
      foot={<Actions error={error} onCancel={onClose} onSave={submit} onDelete={move && (() => onDelete(move))} />}>
      {!lines.length && <Segments label="Direction" options={Object.keys(DIRS) as (keyof typeof DIRS)[]} value={dir} onPick={(d) => { setDir(d); setReason('') }} />}
      <View style={{ gap: 10 }}>
        <WordField ref={field} id="move-reason" label={out ? 'Where did it go?' : 'Where did it come from?'} autoFocus={!move} placeholder={out ? 'Type it, like School fees' : 'Type it, like Gift from family'}
          words={known} value={reason} onChange={setReason} onPick={() => money.current?.focus()} onDone={() => money.current?.focus()} onRemove={(w) => onHide([...hidden, w])} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Field ref={money} id="move-amount" label="Amount" style={s.half} inputMode="decimal" placeholder="$0.00" value={amount} submitBehavior="submit" onChangeText={setAmount} onSubmitEditing={move ? submit : add} />
          {!move && <Flat icon="plus" style={{ minHeight: 48 }} onPress={add}>Add</Flat>}
        </View>
      </View>
      {lines.length > 0 && (
        <View style={s.box}>
          {lines.map((l, i) => (
            <View key={i} style={[s.between, i > 0 && s.above]}>
              <T style={{ flex: 1 }}>{l.reason}</T><T num>{dollars(l.amount)}</T>
              <IconBtn icon="close" label={`Remove ${l.reason}, ${dollars(l.amount)}`} onPress={() => setLines(lines.filter((_, n) => n !== i))} />
            </View>
          ))}
          <View style={[s.between, s.above, { paddingTop: 10 }]}><T bold>Total</T><T num tone="main">{dollars(lines.reduce((sum, l) => sum + l.amount, 0))}</T></View>
        </View>
      )}
      <Labeled label="Day"><DateInput id="move-day" label="Day" value={date} onChange={setDate} /></Labeled>
      <Field id="move-note" label="Note" placeholder="Only if you want" value={note} onChangeText={setNote} />
    </Sheet>
  )
}
