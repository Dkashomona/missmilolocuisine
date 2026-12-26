import { useEffect, useMemo, useRef, useState } from 'react'
import type { Access } from './data/firebase'
import { sampleBackend } from './data/sample'
import { messageFor, SignIn } from './SignIn'
import { PinGate } from './Pin'
import { Glass } from './ui'

/** Chooses where data lives: Firebase once it is set up, sample numbers until then. */
export function Gate() {
  return import.meta.env.MODE !== 'preview' && import.meta.env.VITE_FIREBASE_PROJECT_ID ? <FirebaseGate /> : <SampleGate />
}

function SampleGate() {
  const backend = useMemo(sampleBackend, [])
  return <PinGate backend={backend} />
}

function FirebaseGate() {
  const [access, setAccess] = useState<Access>()
  const recheck = useRef<() => Promise<boolean>>(undefined)
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    import('./data/firebase')
      .then((fb) => {
        if (gone) return
        const watching = fb.watchAccess(setAccess)
        stop = watching.stop
        recheck.current = watching.recheck
      })
      .catch(() => setAccess({ at: 'error' }))
    return () => {
      gone = true
      stop?.()
    }
  }, [])

  if (access?.at === 'ready') return <PinGate key={access.backend.email} backend={access.backend} />
  return (
    <Glass>
      {!access && <p className="muted">Opening…</p>}
      {access?.at === 'signed-out' && <SignIn />}
      {access?.at === 'verify' && <Verify email={access.email} recheck={() => recheck.current!()} />}
      {access?.at === 'ask' && <Ask email={access.email} asked={access.asked} />}
      {access?.at === 'error' && (
        <>
          <p role="alert">Your account could not be checked. Check the connection and try again.</p>
          <button onClick={() => location.reload()}>Try again</button>
        </>
      )}
    </Glass>
  )
}

const leave = async () => (await import('./data/firebase')).leave()

function Verify({ email, recheck }: { email: string; recheck: () => Promise<boolean> }) {
  const [note, setNote] = useState('')
  const look = useRef(recheck)
  look.current = recheck
  // Coming back from the email app is enough; the button is there in case it is not.
  useEffect(() => {
    const back = () => { if (!document.hidden) look.current().catch(() => {}) }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])
  const check = () =>
    recheck().then((ok) => { if (!ok) setNote('Not confirmed yet. Open the link in the email first.') }, (e) => setNote(messageFor(e)))
  const send = async () => {
    try {
      await (await import('./data/firebase')).sendVerification()
      setNote('A new email is on its way.')
    } catch (e) {
      setNote(messageFor(e))
    }
  }
  return (
    <div className="stack">
      <h1>Confirm your email</h1>
      <p className="wrap">Open the link we sent to {email}, then come back here. Check spam too.</p>
      {note && <p className="muted" role="status">{note}</p>}
      <button className="primary" onClick={check}>I opened the link</button>
      <button onClick={send}>Send the email again</button>
      <button className="link" onClick={leave}>Use another account</button>
    </div>
  )
}

function Ask({ email, asked }: { email: string; asked: boolean }) {
  const [error, setError] = useState('')
  const ask = async () => {
    try {
      await (await import('./data/firebase')).askToJoin()
    } catch (e) {
      setError(messageFor(e))
    }
  }
  return (
    <div className="stack">
      <h1>{asked ? 'Waiting for the admin' : 'One more step'}</h1>
      <p className="wrap">
        {asked
          ? 'Your request was sent. This page opens by itself when the admin lets you in.'
          : `${email} is not on the team yet. Ask the admin to let you in.`}
      </p>
      {error && <p className="bad" role="alert">{error}</p>}
      {!asked && <button className="primary" onClick={ask}>Ask to join</button>}
      <button className="link" onClick={leave}>Use another account</button>
    </div>
  )
}
