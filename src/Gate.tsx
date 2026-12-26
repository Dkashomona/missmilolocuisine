import { useEffect, useMemo, useState } from 'react'
import { App } from './App'
import type { Backend } from './data/backend'
import { sampleBackend } from './data/sample'
import { Logo } from './ui'

type State =
  | { at: 'loading' }
  | { at: 'signed-out' }
  | { at: 'not-listed'; email: string }
  | { at: 'error'; message: string }
  | { at: 'ready'; backend: Backend }

/** Chooses where data lives: Firebase once it is set up, sample numbers until then. */
export function Gate() {
  return import.meta.env.VITE_FIREBASE_PROJECT_ID ? <FirebaseGate /> : <SampleGate />
}

function SampleGate() {
  const backend = useMemo(sampleBackend, [])
  return <App backend={backend} />
}

function FirebaseGate() {
  const [state, setState] = useState<State>({ at: 'loading' })
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    import('./data/firebase')
      .then((fb) => {
        if (gone) return
        stop = fb.watchUser(async (user) => {
          if (!user) return setState({ at: 'signed-out' })
          try {
            const backend = await fb.backendFor(user)
            setState(backend ? { at: 'ready', backend } : { at: 'not-listed', email: user.email ?? '' })
          } catch {
            setState({ at: 'error', message: 'Your account could not be checked. Check the connection and open the app again.' })
          }
        })
      })
      .catch(() => setState({ at: 'error', message: 'The app could not start. Check the connection and open it again.' }))
    return () => {
      gone = true
      stop?.()
    }
  }, [])

  if (state.at === 'ready') return <App backend={state.backend} />

  const signIn = async () => {
    const fb = await import('./data/firebase')
    try {
      await fb.signIn()
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request')
        setState({ at: 'error', message: 'Sign-in did not work. Allow pop-ups for this site and try again.' })
    }
  }
  return (
    <main className="gate">
      <Logo />
      <p className="slogan">To lambaka kaka</p>
      {state.at === 'loading' && <p className="muted">Opening…</p>}
      {state.at === 'signed-out' && <button className="primary" onClick={signIn}>Sign in with Google</button>}
      {state.at === 'not-listed' && (
        <>
          <p>{state.email} is not on the team list yet. Ask the admin to add it.</p>
          <button onClick={async () => (await import('./data/firebase')).leave()}>Use another account</button>
        </>
      )}
      {state.at === 'error' && (
        <>
          <p role="alert">{state.message}</p>
          <button onClick={() => location.reload()}>Try again</button>
        </>
      )}
    </main>
  )
}
