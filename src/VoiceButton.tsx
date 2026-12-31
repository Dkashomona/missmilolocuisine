import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { readerAllowed, useReaderQuestion } from './consent'
import { color, Drawing, IconBtn, T } from './ui'

const LONGEST = 60
const HOLD = 450

/** Records like a voice message: hold and let go, or tap once to start and once to send. */
export function VoiceButton({ title = 'Or say it', hint = 'Hold and speak, like "45 dollars at Walmart for food, cash"', beside, disabled, onStart, onDone, onProblem }: {
  title?: string; hint?: string
  /** Another button next to the microphone. It steps aside while recording. */
  beside?: ReactNode; disabled?: boolean; onStart?: () => void; onDone: (uri: string) => void; onProblem: (text: string) => void
}) {
  const { allowed, question } = useReaderQuestion()
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const [on, setOn] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const state = useRef<'off' | 'starting' | 'on'>('off')
  const pressed = useRef(0)
  const gone = useRef(false)
  const felt = useRef(false)

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      if (state.current === 'on') { state.current = 'off'; Promise.resolve(recorder.stop()).catch(() => {}) }
    }
  }, [recorder])

  const start = async () => {
    if (state.current !== 'off') return
    // After a yes, the next press records.
    if (!readerAllowed()) { await allowed(); return }
    state.current = 'starting'
    pressed.current = Date.now()
    onStart?.()
    try {
      if (!(await AudioModule.requestRecordingPermissionsAsync()).granted) throw new Error('no')
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true })
      await recorder.prepareToRecordAsync()
      recorder.record()
      state.current = 'on'
      // The form was closed while the phone asked for permission.
      if (gone.current) { state.current = 'off'; await recorder.stop(); return }
      setSeconds(0)
      setOn(true)
    } catch {
      state.current = 'off'
      if (!gone.current) onProblem('The microphone is not allowed or not found. Turn it on for this app, then try again.')
    }
  }
  const stop = async (send: boolean) => {
    if (state.current !== 'on') return
    state.current = 'off'
    setOn(false)
    try {
      await recorder.stop()
      await setAudioModeAsync({ allowsRecording: false })
      if (send && recorder.uri) onDone(recorder.uri)
    } catch {
      if (send) onProblem('The recording did not work. Try again.')
    }
  }
  const last = useRef(stop)
  last.current = stop
  useEffect(() => {
    if (!on) return
    const from = Date.now()
    const timer = setInterval(() => {
      const n = Math.floor((Date.now() - from) / 1000)
      setSeconds(n)
      if (n >= LONGEST) last.current(true)
    }, 250)
    return () => clearInterval(timer)
  }, [on])

  // A very short tap or a screen reader gives only the press itself, not its start.
  const toggle = () => { if (state.current === 'on') { pressed.current = 0; stop(true) } else start() }

  // The button stays in place while recording, so letting go is still felt by it.
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 }}>
      {on ? (
        <>
          <IconBtn icon="trash" label="Throw the recording away" onPress={() => stop(false)} />
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.danger, opacity: seconds % 2 ? 0.35 : 1 }} />
            <T num>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}</T>
            <T small tone="muted" style={{ flex: 1 }}>Let go, or tap to send</T>
          </View>
        </>
      ) : (
        <>
          <View style={{ flex: 1 }}>
            <T bold>{title}</T>
            <T small tone="muted">{hint}</T>
          </View>
          {beside}
        </>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={on ? 'Send the recording' : 'Record your voice'} disabled={disabled}
        onPressIn={() => { felt.current = true; toggle() }}
        onPress={() => { if (!felt.current) toggle(); felt.current = false }}
        onPressOut={() => { if (state.current === 'on' && pressed.current && Date.now() - pressed.current > HOLD) stop(true); pressed.current = 0; setTimeout(() => { felt.current = false }) }}
        style={{ width: on ? 64 : 56, height: on ? 64 : 56, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: color.main, opacity: disabled ? 0.45 : 1 }}>
        <Drawing icon={on ? 'send' : 'mic'} ink={color.onMain} size={26} />
      </Pressable>
      {question}
    </View>
  )
}
