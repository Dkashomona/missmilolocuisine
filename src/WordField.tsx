import { useState, type Ref } from 'react'
import { View, type TextInputInstance } from 'react-native'
import { Field, Flat, LinkBtn } from './ui'

/** Upper case and spaces do not make another word. */
export const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The words people used, newest first, then the ones the list starts with. Removed ones are left out. */
export function wordList(used: string[], first: readonly string[], hidden: string[]) {
  const list: string[] = []
  for (const w of [...used, ...first]) if (w && w !== 'Other' && !list.some((x) => same(x, w)) && !hidden.some((h) => same(h, w))) list.push(w)
  return list
}
/** Written as the first time, so one word never becomes two. */
export const spelled = (word: string, known: string[]) => known.find((k) => same(k, word)) ?? word.trim()

const SHOWN = 8

/** A field with the words used before under it. A new word joins the list when it is saved. */
export function WordField({ ref, id, label, placeholder, words, value, autoFocus, onChange, onPick, onDone, onRemove }: {
  ref?: Ref<TextInputInstance>; id: string; label: string; placeholder: string; words: string[]; value: string; autoFocus?: boolean
  onChange: (word: string) => void; onPick?: () => void; onDone?: () => void; onRemove?: (word: string) => void
}) {
  const [tidy, setTidy] = useState(false)
  const typed = value.trim().toLowerCase()
  const exact = words.some((w) => same(w, value))
  const list = tidy || exact ? words : words.filter((w) => w.toLowerCase().includes(typed))
  const offered = list.slice(0, tidy ? undefined : SHOWN)
  // The picked word stays in sight.
  if (exact && !offered.some((w) => same(w, value))) offered[SHOWN - 1] = spelled(value, words)
  return (
    <View style={{ gap: 10 }}>
      <Field ref={ref} id={id} label={label} autoFocus={autoFocus} placeholder={placeholder} value={value} returnKeyType={onDone ? 'next' : 'done'} submitBehavior={onDone ? 'submit' : undefined}
        onChangeText={onChange} onSubmitEditing={onDone} />
      {offered.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {offered.map((w) => (
            <Flat key={w} round on={!tidy && same(w, value)} danger={tidy} icon={tidy ? 'close' : undefined} label={tidy ? `Remove ${w} from the list` : w}
              onPress={() => { if (tidy) onRemove?.(w); else { onChange(w); onPick?.() } }}>{w}</Flat>
          ))}
        </View>
      )}
      {onRemove && (words.length > 0 || tidy) && <LinkBtn onPress={() => setTidy(!tidy)}>{tidy ? 'Done' : 'Remove words from this list'}</LinkBtn>}
    </View>
  )
}
