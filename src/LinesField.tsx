import { useRef } from 'react'
import { Pressable, View, type TextInputInstance } from 'react-native'
import { dollars, moneyInput, parseMoney } from './money'
import type { Line } from './types'
import { Btn, Field, IconBtn, s, T } from './ui'

/** Names with a price, and what is typed in the two fields but not added yet. */
export interface Lines { list: Line[]; name: string; amount: string; /** The line that is being changed. */ was?: Line }

export const toLines = (list: Line[] = []): Lines => ({ list, name: '', amount: '' })
/** Text still in the fields counts too, so Save never loses it. Gives back null when the amount cannot be read. */
export function fromLines({ list, name, amount, was }: Lines): Line[] | null {
  const cents = amount.trim() ? parseMoney(amount) : 0
  if (cents === null || (amount.trim() && !name.trim())) return null
  return name.trim() ? [...list, { ...(was?.name === name.trim() ? was : {}), name: name.trim(), amount: cents }] : list
}

export function LinesField({ id, label, hint, none, value, onChange }: {
  id: string; label: string; hint: string; /** What a line without a price says. */ none: string; value: Lines; onChange: (v: Lines) => void
}) {
  const field = useRef<TextInputInstance>(null)
  const { list, name, amount } = value
  const add = () => {
    const next = fromLines(value)
    if (next) onChange(toLines(next))
    field.current?.focus()
  }
  // Tapping a line puts it back in the fields to be changed.
  const change = (i: number) => {
    const rest = fromLines({ ...value, list: list.filter((_, n) => n !== i) })
    if (!rest) return
    onChange({ list: rest, name: list[i].name, amount: list[i].amount ? moneyInput(list[i].amount) : '', was: list[i] })
    field.current?.focus()
  }
  return (
    <View style={{ gap: 8 }}>
      <Field ref={field} id={id} label={label} placeholder={hint} value={name} submitBehavior="submit" onChangeText={(text) => onChange({ ...value, name: text })} onSubmitEditing={add} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Field id={`${id}-amount`} label="Price, $" inputMode="decimal" style={s.half} value={amount} submitBehavior="submit" onChangeText={(text) => onChange({ ...value, amount: text })} onSubmitEditing={add} />
        <Btn disabled={!name.trim() || !fromLines(value)} onPress={add}>Add</Btn>
      </View>
      <View>
        {list.map((l, i) => (
          <View key={i} style={[s.between, i > 0 && s.above]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Change ${l.name}`} onPress={() => change(i)} style={{ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T style={{ flex: 1 }}>{l.name}</T>
              {l.amount ? <T num>{dollars(l.amount)}</T> : <T small tone="muted">{none}</T>}
            </Pressable>
            <IconBtn icon="close" label={`Remove ${l.name}`} onPress={() => onChange({ ...value, list: list.filter((_, n) => n !== i) })} />
          </View>
        ))}
      </View>
    </View>
  )
}
