import { useRef, useState } from 'react'
import { View } from 'react-native'
import { secure } from './platform/secure'
import { Btn, s, Sheet, T } from './ui'

// One answer for this device. Photos and recordings only go to Google after a yes.
const KEY = 'reader-ok'
export const readerAllowed = () => secure.get(KEY) === 'yes'
export const allowReader = (yes: boolean) => secure.set(KEY, yes ? 'yes' : 'no')

/** Asks once before anything is sent to be read. Put `question` on the page, and wait for `allowed` before sending. */
export function useReaderQuestion() {
  const [open, setOpen] = useState(false)
  const waiting = useRef<(yes: boolean) => void>(undefined)
  const allowed = () => {
    if (readerAllowed()) return Promise.resolve(true)
    setOpen(true)
    return new Promise<boolean>((done) => { waiting.current = done })
  }
  const answer = (yes: boolean) => {
    if (yes) allowReader(true)
    setOpen(false)
    waiting.current?.(yes)
  }
  const question = open && (
    <Sheet title="Can Google read it for you?" onClose={() => answer(false)}
      foot={<View style={s.two}><Btn style={s.half} onPress={() => answer(false)}>No, I will type</Btn><Btn main style={s.half} onPress={() => answer(true)}>Yes, allow</Btn></View>}>
      <T>To fill in the form, the app sends your receipt photo or your voice recording to Gemini, an AI service of Google. It also sends the names of your stores, items and catering jobs, so the answer fits.</T>
      <T>Google sends back the store, the items and the amounts. You always check them before anything is saved.</T>
      <T small tone="muted">You can change this later in your account.</T>
    </Sheet>
  )
  return { allowed, question }
}
