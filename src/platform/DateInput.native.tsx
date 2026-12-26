import DateTimePicker from '@react-native-community/datetimepicker'
import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import { fromDay, niceTime, toDay, toTime } from '../dates'
import { color, inputLook } from '../ui'

/** Phones: the phone's own day and time picker. */
export function DateInput({ id, label, mode = 'date', value, onChange }: {
  id: string; label: string; mode?: 'date' | 'time'; value: string; onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const now = value ? (mode === 'date' ? fromDay(value) : at(value)) : new Date()
  const shown = value && (mode === 'date'
    ? fromDay(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : niceTime(value))
  return (
    <View>
      <Pressable id={id} accessibilityRole="button" accessibilityLabel={`${label}, ${shown || 'not set'}`} onPress={() => setOpen(!open)} style={[inputLook, { justifyContent: 'center' }]}>
        <Text style={{ color: shown ? color.text : color.faint, fontSize: 16 }}>{shown || 'Pick'}</Text>
      </Pressable>
      {open && (
        <DateTimePicker mode={mode} value={now} themeVariant="dark" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, picked) => {
            if (Platform.OS === 'android') setOpen(false)
            if (event.type === 'set' && picked) onChange(mode === 'date' ? toDay(picked) : toTime(picked))
          }} />
      )}
    </View>
  )
}

const at = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return new Date(2000, 0, 1, h, m)
}
