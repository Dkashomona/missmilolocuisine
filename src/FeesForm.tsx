import { useState } from 'react'
import { View } from 'react-native'
import { fromLines, LinesField, toLines } from './LinesField'
import { moneyInput, parseMoney } from './money'
import type { Business } from './types'
import { Actions, Btn, Field, IconBtn, s, Sheet, T } from './ui'

/** Extra items, serving fees and the deposit. The admin sets them once, and each job uses them. */
export function FeesForm({ business, onClose, onSave }: { business?: Business; onClose: () => void; onSave: (b: Business) => void }) {
  const [extras, setExtras] = useState(() => toLines(business?.extras))
  const [ranges, setRanges] = useState(() => (business?.serving ?? []).map((r) => ({ from: String(r.from), to: String(r.to), fee: moneyInput(r.fee) })))
  const [deposit, setDeposit] = useState(moneyInput(business?.deposit ?? 0))
  const [days, setDays] = useState(business?.finalDays ? String(business.finalDays) : '')
  const [error, setError] = useState('')
  const set = (i: number, k: 'from' | 'to' | 'fee') => (text: string) => setRanges(ranges.map((r, n) => (n === i ? { ...r, [k]: text } : r)))

  const submit = () => {
    const list = fromLines(extras)
    if (!list) return setError('Check the name and price of the extra item.')
    const serving = []
    for (const r of ranges.filter((x) => x.from.trim() || x.to.trim() || x.fee.trim())) {
      const [from, to, fee] = [Number(r.from), Number(r.to), parseMoney(r.fee)]
      if (![r.from, r.to].every((x) => /^\d+$/.test(x.trim())) || to < from || !fee) return setError('Check the serving fees. Type them like 100, 150 and 200.')
      serving.push({ from, to, fee })
    }
    const cents = deposit.trim() ? parseMoney(deposit) : 0
    if (cents === null) return setError('Type the deposit like 500')
    if (days.trim() && !/^\d+$/.test(days.trim())) return setError('The number of days must be a whole number.')
    onSave({ ...business, id: 'main', extras: list, serving: serving.sort((a, b) => a.from - b.from), deposit: cents || undefined, finalDays: Number(days) || undefined })
  }
  return (
    <Sheet title="Extra items, fees and deposit" onClose={onClose} foot={<Actions error={error} onCancel={onClose} onSave={submit} />}>
      <T bold>Serving fee, by number of guests</T>
      {ranges.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <Field id={`from-${i}`} label="From" style={s.half} inputMode="numeric" value={r.from} onChangeText={set(i, 'from')} />
          <Field id={`to-${i}`} label="To" style={s.half} inputMode="numeric" value={r.to} onChangeText={set(i, 'to')} />
          <Field id={`fee-${i}`} label="Fee, $" style={s.half} inputMode="decimal" value={r.fee} onChangeText={set(i, 'fee')} />
          <IconBtn icon="close" label={`Remove serving fee ${i + 1}`} onPress={() => setRanges(ranges.filter((_, n) => n !== i))} />
        </View>
      ))}
      <Btn onPress={() => setRanges([...ranges, { from: '', to: '', fee: '' }])}>Add a serving fee</Btn>
      <T bold>Deposit and last payment</T>
      <View style={s.two}>
        <Field id="deposit" label="Deposit, $" style={s.half} inputMode="decimal" value={deposit} onChangeText={setDeposit} />
        <Field id="final-days" label="Rest, days before" style={s.half} inputMode="numeric" value={days} onChangeText={setDays} />
      </View>
      <T bold>Extra items</T>
      <LinesField id="extra" label="Extra item" hint="Type it, like Goat Stew" none="No price yet" value={extras} onChange={setExtras} />
      <T small tone="muted">Tap an item to change it. An item without a price asks for the price when you add it to a job.</T>
    </Sheet>
  )
}
