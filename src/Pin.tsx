import { useCallback, useEffect, useRef, useState } from 'react'
import { App } from './App'
import type { Backend } from './data/backend'
import { clearPin, hasPin, savePin, TRIES, tryPin } from './pin-store'
import { Glass } from './ui'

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
    const change = () => {
      if (document.hidden) left = Date.now()
      else if (left && Date.now() - left > AWAY) setOpen(false)
    }
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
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
    <>
      {/* Stays in place under the lock, so a half-typed expense is not lost. */}
      {started && <App backend={latest.current} changePin={() => { setChoosing(true); setOpen(false) }} />}
      {!open && (choosing
        ? <Choose onPick={(pin) => savePin(backend.email, pin).then(enter)} onCancel={started ? enter : undefined} />
        : <Unlock email={backend.email} onOpen={enter} onForgot={leave} />)}
    </>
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
      {onCancel && <button className="link" onClick={onCancel}>Keep my old PIN</button>}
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
      <button className="link" onClick={onForgot}>Forgot PIN? Sign in again</button>
    </Keypad>
  )
}

function Keypad({ title, note, onDone, children }: {
  title: string; note: string; onDone: (pin: string) => Promise<void>; children?: React.ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [pin, setPin] = useState('')
  const busy = useRef(false)
  // A dialog, so it covers any form that was left open in the app.
  useEffect(() => {
    const d = dialog.current!
    if (!d.open) d.showModal()
    d.focus()
    return () => d.close()
  }, [])
  const add = useCallback((n: string) => setPin((p) => (p.length < LENGTH ? p + n : p)), [])
  const done = async () => {
    if (pin.length < LENGTH || busy.current) return
    busy.current = true
    await onDone(pin)
    busy.current = false
    setPin('')
  }
  return (
    <dialog ref={dialog} className="lock" tabIndex={-1} aria-label={title} onCancel={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (/^\d$/.test(e.key)) add(e.key)
        else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
        else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) done()
        else if (e.key === 'Escape') e.preventDefault()
      }}>
      <Glass>
        <div>
          <h1>{title}</h1>
          <p className="muted" role="status">{note}</p>
        </div>
        <div className="boxes" role="img" aria-label={`${pin.length} of ${LENGTH} digits typed`}>
          {Array.from({ length: LENGTH }, (_, i) => <i key={i} data-on={i < pin.length || undefined} data-now={i === pin.length || undefined} />)}
        </div>
        <div className="keys">
          {[...'123456789'].map((n) => <button key={n} onClick={() => add(n)}>{n}</button>)}
          <button aria-label="Delete last digit" onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
          <button onClick={() => add('0')}>0</button>
          <button className="primary" disabled={pin.length < LENGTH} onClick={done}>OK</button>
        </div>
        {children}
      </Glass>
    </dialog>
  )
}
