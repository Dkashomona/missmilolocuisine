import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { fromDay, niceTime, toDay } from './dates'
import { MonthGrid } from './MonthGrid'
import { Btn, color, Drawing, inputLook, Labeled, s, Sheet, T, Two } from './ui'

interface Props { id: string; label: string; value: string; onChange: (v: string) => void }

const Closed = ({ id, label, shown, onPress }: { id: string; label: string; shown: string; onPress: () => void }) => (
  <Pressable id={id} accessibilityRole="button" accessibilityLabel={`${label}, ${shown || 'not set'}`} onPress={onPress} style={[inputLook, s.between]}>
    <T numberOfLines={1} style={{ flex: 1, color: shown ? color.text : color.faint }}>{shown || 'Pick'}</T><Drawing icon="down" ink={color.muted} />
  </Pressable>
)

/** Picks a day from a month. The same on phones and on the website. */
export function DateInput({ id, label, value, onChange, mark }: Props & {
  /** Says what is special about a day. Such a day gets a dot. */
  mark?: (day: string) => string | undefined
}) {
  const [open, setOpen] = useState(false)
  const shown = value && fromDay(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  return (
    <>
      <Closed id={id} label={label} shown={shown} onPress={() => setOpen(true)} />
      {open && <DaySheet label={label} value={value} mark={mark} onClose={() => setOpen(false)} onPick={(d) => { onChange(d); setOpen(false) }} />}
    </>
  )
}

function DaySheet({ label, value, mark, onPick, onClose }: {
  label: string; value: string; mark?: (day: string) => string | undefined; onPick: (day: string) => void; onClose: () => void
}) {
  const today = toDay(new Date())
  const [month, setMonth] = useState(`${(value || today).slice(0, 7)}-01`)
  return (
    <Sheet title={label} onClose={onClose}>
      <MonthGrid month={month} onMonth={setMonth}>
        {(day) => {
          const note = mark?.(day)
          const picked = day === value
          const name = fromDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
          return (
            <Pressable accessibilityRole="button" accessibilityLabel={note ? `${name}, ${note}` : name} accessibilityState={{ selected: picked }} aria-pressed={picked} onPress={() => onPick(day)}
              style={({ pressed }) => ({
                height: 48, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1,
                backgroundColor: picked ? color.main : color.dark, borderColor: picked ? color.main : day === today ? color.main : 'transparent',
              })}>
              <T bold style={{ color: picked ? color.onMain : color.text, lineHeight: 20 }}>{Number(day.slice(8))}</T>
              {note && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: picked ? color.onMain : color.main }} />}
            </Pressable>
          )
        }}
      </MonthGrid>
      {mark && <T small tone="muted"><T small tone="main">●</T> Booked or not available</T>}
      <Btn onPress={() => onPick(today)}>Today</Btn>
    </Sheet>
  )
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const HALVES = ['AM', 'PM'] as const

export function TimeInput({ id, label, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Closed id={id} label={label} shown={value && niceTime(value)} onPress={() => setOpen(true)} />
      {open && <TimeSheet label={label} value={value} onClose={() => setOpen(false)} onPick={(t) => { onChange(t); setOpen(false) }} />}
    </>
  )
}

function TimeSheet({ label, value, onPick, onClose }: { label: string; value: string; onPick: (time: string) => void; onClose: () => void }) {
  const [h, m] = (value || '12:00').split(':').map(Number)
  const [hour, setHour] = useState(h % 12 || 12)
  const [minute, setMinute] = useState(m)
  const [half, setHalf] = useState<(typeof HALVES)[number]>(h < 12 ? 'AM' : 'PM')
  // A time that was typed before, like 6:08, stays possible.
  const minutes = [...new Set([0, 15, 30, 45, m])].sort((a, b) => a - b)
  const time = `${String((hour % 12) + (half === 'PM' ? 12 : 0)).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  const key = (name: string, on: boolean, onPress: () => void, spoken = name) => (
    <Pressable key={name} accessibilityRole="button" accessibilityLabel={spoken} aria-pressed={on} accessibilityState={{ selected: on }} onPress={onPress}
      style={{ flexGrow: 1, flexBasis: '15%', height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.main : color.dark }}>
      <T bold style={{ color: on ? color.onMain : color.text }}>{name}</T>
    </Pressable>
  )
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } as const
  return (
    <Sheet title={label} onClose={onClose}>
      <T center h1 aria-live="polite">{niceTime(time)}</T>
      <Labeled label="Hour"><View style={row}>{HOURS.map((n) => key(String(n), n === hour, () => setHour(n), `${n} o'clock`))}</View></Labeled>
      <Labeled label="Minutes"><View style={row}>{minutes.map((n) => key(`:${String(n).padStart(2, '0')}`, n === minute, () => setMinute(n), `${n} minutes`))}</View></Labeled>
      <View style={row}>{HALVES.map((x) => key(x, x === half, () => setHalf(x)))}</View>
      <Two>
        {value !== '' && <Btn style={s.half} onPress={() => onPick('')}>No time</Btn>}
        <Btn main style={s.half} onPress={() => onPick(time)}>Done</Btn>
      </Two>
    </Sheet>
  )
}
