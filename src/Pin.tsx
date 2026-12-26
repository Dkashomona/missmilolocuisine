import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState, Platform, StyleSheet, View } from 'react-native'
import { App } from './App'
import type { Backend } from './data/backend'
import { clearPin, hasPin, savePin, TRIES, tryPin } from './pin-store'
import { Btn, color, Glass, LinkBtn, Locked, T } from './ui'

const LENGTH = 4
const AWAY = 5 * 60_000

/** Keeps the app behind a 4-digit PIN on this device. The account is what protects the data; the PIN is the quick lock. */
export function PinGate({ backend }: { backend: Backend }) {
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const [choosing, setChoosing] = useState(() => !hasPin(backend.email))

  // Locks again after five minutes away, so taking a receipt photo does not lock it.
  useEffect(() => {
    let left = 0
    const watch = AppState.addEventListener('change', (now) => {
      if (now === 'background') left = Date.now()
      else if (now === 'active') {
        if (left && Date.now() - left > AWAY) setOpen(false)
        left = 0
      }
    })
    return () => watch.remove()
  }, [])

  const enter = () => { setChoosing(false); setStarted(true); setOpen(true) }
  const leave = async () => {
    clearPin(backend.email)
    if (backend.signOut) await backend.signOut()
    else setChoosing(true)
  }
  const inside: Backend = { ...backend, signOut: backend.signOut && leave }
  const latest = useRef(inside)
  if (latest.current.role !== backend.role || latest.current.email !== backend.email) latest.current = inside

  return (
    <View style={{ flex: 1 }}>
      {/* Stays in place under the lock, so a half-typed expense is not lost. */}
      {started && (
        <Locked.Provider value={!open}>
          <View style={{ flex: 1, display: open ? 'flex' : 'none' }}>
            <App backend={latest.current} changePin={() => { setChoosing(true); setOpen(false) }} />
          </View>
        </Locked.Provider>
      )}
      {!open && (
        <View style={StyleSheet.absoluteFill}>
          {choosing
            ? <Choose onPick={(pin) => savePin(backend.email, pin).then(enter)} onCancel={started ? enter : undefined} />
            : <Unlock email={backend.email} onOpen={enter} onForgot={leave} />}
        </View>
      )}
    </View>
  )
}

function Choose({ onPick, onCancel }: { onPick: (pin: string) => void; onCancel?: () => void }) {
  const [first, setFirst] = useState('')
  const [note, setNote] = useState('You will use it to open the app on this device.')
  return (
    <Keypad key={first} title={first ? 'Type it again' : 'Choose a 4-digit PIN'} note={note}
      onDone={async (pin) => {
        if (!first) { setFirst(pin); setNote('To be sure you know it.') }
        else if (pin === first) onPick(pin)
        else { setFirst(''); setNote('Those were not the same. Choose a PIN again.') }
      }}>
      {onCancel && <LinkBtn onPress={onCancel}>Keep my old PIN</LinkBtn>}
    </Keypad>
  )
}

function Unlock({ email, onOpen, onForgot }: { email: string; onOpen: () => void; onForgot: () => void }) {
  const [note, setNote] = useState('Type your PIN')
  return (
    <Keypad title="Welcome back!" note={note}
      onDone={async (pin) => {
        const left = await tryPin(email, pin)
        if (left === TRIES) onOpen()
        else if (left <= 0) onForgot()
        else setNote(`Wrong PIN. ${left} ${left === 1 ? 'try' : 'tries'} left.`)
      }}>
      <LinkBtn onPress={onForgot}>Forgot PIN? Sign in again</LinkBtn>
    </Keypad>
  )
}

function Keypad({ title, note, onDone, children }: {
  title: string; note: string; onDone: (pin: string) => Promise<void>; children?: ReactNode
}) {
  const [pin, setPin] = useState('')
  const busy = useRef(false)
  const add = useCallback((n: string) => setPin((p) => (p.length < LENGTH ? p + n : p)), [])
  const back = () => setPin((p) => p.slice(0, -1))
  const done = async () => {
    if (pin.length < LENGTH || busy.current) return
    busy.current = true
    await onDone(pin)
    busy.current = false
    setPin('')
  }
  // On a computer the keyboard works too.
  const press = useRef((_key: string): boolean => false)
  press.current = (key) => {
    if (/^\d$/.test(key)) add(key)
    else if (key === 'Backspace') back()
    else if (key === 'Enter' && pin.length === LENGTH) done()
    else return false
    return true
  }
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const key = (e: KeyboardEvent) => { if (press.current(e.key)) e.preventDefault() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <Glass>
      <View>
        <T h1>{title}</T>
        <T tone="muted" role="status" aria-live="polite">{note}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }} accessible accessibilityLabel={`${pin.length} of ${LENGTH} digits typed`}>
        {Array.from({ length: LENGTH }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: '#08080b', borderWidth: 2, borderColor: i === pin.length ? color.gold : '#ffffff1f', alignItems: 'center', justifyContent: 'center' }}>
            {i < pin.length && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color.text }} />}
          </View>
        ))}
      </View>
      {['123', '456', '789'].map((line) => (
        <View key={line} style={{ flexDirection: 'row', gap: 12 }}>
          {[...line].map((n) => <Btn key={n} big style={{ flex: 1 }} onPress={() => add(n)}>{n}</Btn>)}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Btn big style={{ flex: 1 }} label="Delete last digit" onPress={back}>⌫</Btn>
        <Btn big style={{ flex: 1 }} onPress={() => add('0')}>0</Btn>
        <Btn big gold style={{ flex: 1 }} disabled={pin.length < LENGTH} onPress={done}>OK</Btn>
      </View>
      {children}
    </Glass>
  )
}
