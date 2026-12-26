import { useRef } from 'react'
import { Pressable, View, type TextInputInstance } from 'react-native'
import { itemsOf } from './messages'
import { Btn, Field, s, T } from './ui'

/** The list, and what is typed in the field but not added yet. */
export interface Items { list: string[]; draft: string }

export const toItems = (text?: string): Items => ({ list: itemsOf(text), draft: '' })
/** One item on each line. Text still in the field counts too, so Save never loses it. */
export const fromItems = ({ list, draft }: Items) => [...list, draft.trim()].filter(Boolean).join('\n') || undefined

export function ItemsField({ id, label, value, onChange }: { id: string; label: string; value: Items; onChange: (v: Items) => void }) {
  const input = useRef<TextInputInstance>(null)
  const { list, draft } = value
  const add = () => {
    if (draft.trim()) onChange({ list: [...list, draft.trim()], draft: '' })
    input.current?.focus()
  }
  // Tapping an item puts it back in the field to be changed.
  const change = (i: number) => {
    onChange({ list: [...list.filter((_, n) => n !== i), draft.trim()].filter(Boolean), draft: list[i] })
    input.current?.focus()
  }
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Field ref={input} id={id} label={label} placeholder="Type one item, like Pondu" style={s.half} value={draft} submitBehavior="submit" returnKeyType="done"
          onChangeText={(text) => onChange({ list, draft: text })} onSubmitEditing={add} />
        <Btn disabled={!draft.trim()} onPress={add}>Add</Btn>
      </View>
      {list.map((item, i) => (
        <View key={i} style={[s.between, i > 0 && s.above]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Change ${item}`} onPress={() => change(i)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
            <T>• {item}</T>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item}`} onPress={() => onChange({ list: list.filter((_, n) => n !== i), draft })}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <T tone="muted" bold>✕</T>
          </Pressable>
        </View>
      ))}
    </View>
  )
}
