import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { settings } from './config'
import { App } from './App'
import { DeleteAccount } from './DeleteAccount'
import type { Access } from './data/firebase'
import { sampleBackend } from './data/sample'
import { messageFor, SignIn } from './SignIn'
import { PinGate } from './Pin'
import { Btn, Glass, LinkBtn, T, Working } from './ui'

/** Chooses where data lives: Firebase once it is set up, sample numbers until then. */
export function Gate() {
  return settings ? <FirebaseGate /> : <SampleGate />
}

function SampleGate() {
  const backend = useMemo(sampleBackend, [])
  return <PinGate backend={backend} />
}

/** Opens the whole app with sample numbers, without an account. Nothing is kept. */
function LookAround({ onLeave }: { onLeave: () => void }) {
  const backend = useMemo(() => ({ ...sampleBackend(), signOut: async () => onLeave() }), [onLeave])
  return <App backend={backend} />
}

function FirebaseGate() {
  const [trying, setTrying] = useState(false)
  const leaveSample = useCallback(() => setTrying(false), [])
  const [access, setAccess] = useState<Access>()
  const [round, setRound] = useState(0)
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
  }, [round])

  if (access?.at === 'ready') return <PinGate key={access.backend.email} backend={access.backend} />
  if (trying) return <LookAround onLeave={leaveSample} />
  return (
    <Glass>
      {!access && <Working>Opening…</Working>}
      {access?.at === 'signed-out' && <SignIn onTry={() => setTrying(true)} />}
      {access?.at === 'verify' && <Verify email={access.email} recheck={() => recheck.current!()} />}
      {access?.at === 'ask' && <Ask email={access.email} asked={access.asked} onTry={() => setTrying(true)} />}
      {access?.at === 'error' && (
        <>
          <T role="alert">Your account could not be checked. Check the connection and try again.</T>
          <Btn onPress={() => { setAccess(undefined); setRound(round + 1) }}>Try again</Btn>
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
    const watch = AppState.addEventListener('change', (now) => { if (now === 'active') look.current().catch(() => {}) })
    return () => watch.remove()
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
    <>
      <T h1>Confirm your email</T>
      <T>Open the link we sent to {email}, then come back here. Check spam too.</T>
      {note !== '' && <T tone="muted" role="status">{note}</T>}
      <Btn main onPress={check}>I opened the link</Btn>
      <Btn onPress={send}>Send the email again</Btn>
      <LinkBtn onPress={leave}>Use another account</LinkBtn>
      <DeleteAccount />
    </>
  )
}

function Ask({ email, asked, onTry }: { email: string; asked: boolean; onTry: () => void }) {
  const [error, setError] = useState('')
  const ask = async () => {
    try {
      await (await import('./data/firebase')).askToJoin()
    } catch (e) {
      setError(messageFor(e))
    }
  }
  return (
    <>
      <T h1>{asked ? 'Waiting for the admin' : 'One more step'}</T>
      <T>
        {asked
          ? `You are signed in as ${email}. Your request was sent, and this page opens by itself when the admin lets you in.`
          : `${email} is not on the team yet. Ask the admin to let you in. If you are the admin, use the account that is on the team list.`}
      </T>
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      {!asked && <Btn main onPress={ask}>Ask to join</Btn>}
      <Btn onPress={onTry}>Look around with sample numbers</Btn>
      <LinkBtn onPress={leave}>Use another account</LinkBtn>
      <DeleteAccount />
    </>
  )
}
