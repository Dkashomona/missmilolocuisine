import { useState } from 'react'
import { Platform } from 'react-native'
import { PageLinks } from './links'
import { Btn, Field, LinkBtn, T } from './ui'

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'That email already has an account. Go back to sign in, or use "Forgot password".',
  'auth/invalid-credential': 'The email or password is not right. If you are new, create an account first.',
  'auth/invalid-email': 'Check the email address.',
  'auth/weak-password': 'Pick a longer password.',
  'auth/password-does-not-meet-requirements': 'Pick a stronger password, with letters and numbers.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check the internet and try again.',
  'auth/popup-blocked': 'The Google window was blocked. Allow pop-ups for this site and try again.',
}
MESSAGES['auth/user-not-found'] = MESSAGES['auth/wrong-password'] = MESSAGES['auth/invalid-credential']!
const CLOSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export const messageFor = (e: unknown) => MESSAGES[(e as { code?: string }).code ?? ''] ?? 'That did not work. Try again.'

type Mode = 'in' | 'new' | 'reset'
const TITLES = { in: 'Sign in', new: 'Create your account', reset: 'Reset your password' }
const BUTTONS = { in: 'Sign in', new: 'Create account', reset: 'Send me a link' }

export function SignIn({ onTry }: { onTry: () => void }) {
  const [mode, setMode] = useState<Mode>('in')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (text: string) => setF({ ...f, [k]: text })
  const go = (m: Mode) => { setMode(m); setError(''); setSent('') }

  const attempt = async (work: (fb: typeof import('./data/firebase')) => Promise<unknown>) => {
    setError('')
    setSent('')
    setBusy(true)
    try {
      await work(await import('./data/firebase'))
      return true
    } catch (e) {
      if (!CLOSED.includes((e as { code?: string }).code ?? '')) setError(messageFor(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  const submit = async () => {
    const [name, email] = [f.name.trim(), f.email.trim()]
    if (mode === 'new' && !name) return setError('Type your name.')
    if (!email) return setError('Type your email.')
    if (mode === 'in' && !f.password) return setError('Type your password.')
    if (mode === 'new' && f.password.length < 8) return setError('The password needs at least 8 characters.')
    if (mode === 'in') await attempt((fb) => fb.signInEmail(email, f.password))
    if (mode === 'new') await attempt((fb) => fb.createAccount(name, email, f.password))
    if (mode === 'reset') {
      const ok = await attempt((fb) => fb.sendReset(email).catch((e) => { if (e.code !== 'auth/user-not-found') throw e }))
      if (ok) setSent(`If ${email} has an account, a link is on its way. Check spam too.`)
    }
  }

  return (
    <>
      <T h1>{TITLES[mode]}</T>
      {mode === 'new' && <Field id="name" label="Your name" autoComplete="name" maxLength={80} value={f.name} onChangeText={set('name')} />}
      <Field id="email" label="Email" inputMode="email" autoCapitalize="none" autoCorrect={false} autoComplete="email" value={f.email} onChangeText={set('email')} onSubmitEditing={submit} />
      {mode !== 'reset' && (
        <Field id="password" label={mode === 'new' ? 'Password, 8 characters or more' : 'Password'} secureTextEntry autoCapitalize="none"
          autoComplete={mode === 'new' ? 'new-password' : 'current-password'} value={f.password} onChangeText={set('password')} onSubmitEditing={submit} />
      )}
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      {sent !== '' && <T role="status">{sent}</T>}
      <Btn main disabled={busy} onPress={submit}>{BUTTONS[mode]}</Btn>
      {mode === 'in' ? (
        <>
          <Btn onPress={() => go('new')}>Create an account</Btn>
          <LinkBtn onPress={() => go('reset')}>Forgot password?</LinkBtn>
        </>
      ) : <LinkBtn onPress={() => go('in')}>Back to sign in</LinkBtn>}
      {mode !== 'reset' && Platform.OS === 'web' && (
        <>
          <T small tone="muted" center>or</T>
          <Btn disabled={busy} onPress={() => attempt((fb) => fb.signInGoogle())}>Continue with Google</Btn>
        </>
      )}
      {mode === 'in' && Platform.OS !== 'web' && (
        <T small tone="muted" center>Used Google on the website? Tap "Forgot password" once to make a password for this email.</T>
      )}
      {mode === 'in' && <LinkBtn onPress={onTry}>Look around with sample numbers</LinkBtn>}
      <PageLinks />
    </>
  )
}
