import { useState } from 'react'
import { newId } from './data/backend'
import { moneyInput, parseMoney } from './money'
import { DateInput } from './platform/DateInput'
import { IN_REASONS, OUT_REASONS, PLACES, type Check, type Move, type Place } from './types'
import { Btn, Chips, Field, Labeled, s, Sheet, T, Two } from './ui'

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
    onSave({ id: check?.id ?? newId(), createdAt: check?.createdAt ?? Date.now(), date, ...amounts })
  }
  return (
    <Sheet title={check ? 'Change money count' : 'Count the money'} onClose={onClose}>
      <T small tone="muted">Type what is really there at the end of this day. Leave a line empty if there is nothing.</T>
      <Labeled label="Day"><DateInput id="check-day" label="Day" value={date} onChange={setDate} /></Labeled>
      {PLACE_KEYS.map((p) => (
        <Field key={p} id={`check-${p}`} label={`${PLACES[p]}, $`} inputMode="decimal" value={f[p]} onChangeText={(v) => setF({ ...f, [p]: v })} />
      ))}
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {check && <Btn danger style={s.half} onPress={() => onDelete(check)}>Delete</Btn>}
        <Btn gold style={s.half} onPress={submit}>Save</Btn>
      </Two>
    </Sheet>
  )
}

const DIRS = { 'Money went out': 'out', 'Money came in': 'in' } as const

export function MoveForm({ move, today, onClose, onSave, onDelete }: {
  move?: Move; today: string; onClose: () => void; onSave: (m: Move) => void; onDelete: (m: Move) => void
}) {
  const [dir, setDir] = useState<keyof typeof DIRS>(move?.dir === 'in' ? 'Money came in' : 'Money went out')
  const [reason, setReason] = useState<Move['reason']>(move?.reason ?? 'App fees')
  const [amount, setAmount] = useState(moneyInput(move?.amount ?? 0))
  const [date, setDate] = useState(move?.date ?? today)
  const [note, setNote] = useState(move?.note ?? '')
  const [error, setError] = useState('')
  const out = DIRS[dir] === 'out'

  const submit = () => {
    const cents = parseMoney(amount)
    if (!cents) return setError('Type the amount, like 45.50')
    if (!date) return setError('Pick the day.')
    onSave({ id: move?.id ?? newId(), createdAt: move?.createdAt ?? Date.now(), dir: DIRS[dir], reason, amount: cents, date, note: note.trim() || undefined })
  }
  return (
    <Sheet title={move ? 'Change where money went' : 'Say where money went'} onClose={onClose}>
      <T small tone="muted">Use this for money that is not a sale and not a business expense.</T>
      <Chips label="Direction" options={Object.keys(DIRS) as (keyof typeof DIRS)[]} value={dir}
        onPick={(d) => { setDir(d); setReason(DIRS[d] === 'out' ? OUT_REASONS[0] : IN_REASONS[0]) }} />
      <Chips label="Why" options={(out ? OUT_REASONS : IN_REASONS) as readonly Move['reason'][]} value={reason} onPick={setReason} />
      <Field id="move-amount" label="Amount in dollars" inputMode="decimal" value={amount} onChangeText={setAmount} />
      <Labeled label="Day"><DateInput id="move-day" label="Day" value={date} onChange={setDate} /></Labeled>
      <Field id="move-note" label="Note" value={note} onChangeText={setNote} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {move && <Btn danger style={s.half} onPress={() => onDelete(move)}>Delete</Btn>}
        <Btn gold style={s.half} onPress={submit}>Save</Btn>
      </Two>
    </Sheet>
  )
}
