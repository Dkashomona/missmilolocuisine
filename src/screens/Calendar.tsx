import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Ctx } from '../App'
import { dayInfo, type DayState } from '../calendar'
import { fromDay, niceTime } from '../dates'
import { MonthGrid } from '../MonthGrid'
import { Btn, color, Field, Fold, Pill, Row, s, Sheet, T } from '../ui'

const LOOK: Record<DayState, { backgroundColor: string; borderColor: string; ink: string }> = {
  Free: { backgroundColor: color.dark, borderColor: 'transparent', ink: color.text },
  Asking: { backgroundColor: color.dark, borderColor: color.gold, ink: color.text },
  Booked: { backgroundColor: color.gold, borderColor: color.gold, ink: color.onGold },
  'Not available': { backgroundColor: '#ffffff14', borderColor: 'transparent', ink: color.muted },
}
const STATES = Object.keys(LOOK) as DayState[]

/** Stays on the same month after looking at a job. */
let lastMonth: string | undefined

export function Calendar(ctx: Ctx) {
  const { today } = ctx
  const [month, setMonth] = useState(lastMonth ?? `${today.slice(0, 7)}-01`)
  const [day, setDay] = useState<string>()
  return (
    <Fold title="Calendar">
      <MonthGrid month={month} onMonth={(first) => { lastMonth = first; setMonth(first) }}>
        {(d) => <Day day={d} {...ctx} onPress={() => setDay(d)} />}
      </MonthGrid>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6 }}>
        {STATES.map((state) => (
          <View key={state} style={s.line}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: LOOK[state].backgroundColor, borderColor: LOOK[state].borderColor }}>
              {state === 'Not available' && <T tone="muted" style={{ fontSize: 13, lineHeight: 16 }}>✕</T>}
            </View>
            <T small tone="muted">{state}</T>
          </View>
        ))}
      </View>
      {day && <DaySheet {...ctx} day={day} onClose={() => setDay(undefined)} />}
    </Fold>
  )
}

function Day({ day, rows, today, onPress }: Ctx & { day: string; onPress: () => void }) {
  const { state, jobs } = dayInfo(day, rows)
  const look = LOOK[state]
  const name = fromDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name}, ${state}${jobs.length > 1 ? `, ${jobs.length} jobs` : ''}`} onPress={onPress}
      style={({ pressed }) => ({ height: 46, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: look.backgroundColor, borderColor: look.borderColor, opacity: pressed ? 0.6 : day < today ? 0.5 : 1 })}>
      <T bold style={{ color: look.ink, lineHeight: 19, textDecorationLine: day === today ? 'underline' : 'none' }}>{Number(day.slice(8))}</T>
      {(jobs.length > 1 || state === 'Not available') && <T style={{ color: look.ink, fontSize: 12, lineHeight: 14 }}>{state === 'Not available' ? '✕' : `${jobs.length} jobs`}</T>}
    </Pressable>
  )
}

function DaySheet({ day, rows, admin, save, drop, openJob, goJob, onClose }: Ctx & { day: string; onClose: () => void }) {
  const { state, jobs, off } = dayInfo(day, rows)
  const [note, setNote] = useState('')
  return (
    <Sheet title={fromDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} onClose={onClose}>
      <View style={s.line}><Pill>{state}</Pill>{off?.note && <T style={{ flex: 1 }}>{off.note}</T>}</View>
      {jobs.length > 0 && (
        <View>
          {jobs.map((j, i) => (
            <Row key={j.id} first={!i} title={j.client} onPress={() => { onClose(); goJob(j.id) }} right={<T small tone="muted">{j.status}</T>}
              detail={[j.time && niceTime(j.time), `${j.guests} guests`, j.place].filter(Boolean).join(' · ')} />
          ))}
        </View>
      )}
      <Btn gold onPress={() => { onClose(); openJob(undefined, day) }}>New job on this day</Btn>
      {admin && (off ? (
        <Btn onPress={() => { drop('daysOff', off); onClose() }}>Make available again</Btn>
      ) : (
        <>
          <Field id="off-note" label="Why not available, if you want" value={note} onChangeText={setNote} />
          <Btn onPress={() => { save('daysOff', { id: day, note: note.trim() || undefined }); onClose() }}>Mark not available</Btn>
        </>
      ))}
    </Sheet>
  )
}
