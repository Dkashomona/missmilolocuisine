import { useState } from 'react'
import { View } from 'react-native'
import { messageFor } from './SignIn'
import { Btn, Field, LinkBtn, s, T, Working } from './ui'

/** For everyone with an account, also before the admin lets them in. `alone` is the only admin, who would leave the business without one. */
export function DeleteAccount({ alone }: { alone?: boolean }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [needs, setNeeds] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const start = async () => {
    setNeeds((await import('./data/firebase')).hasPassword())
    setOpen(true)
  }
  const remove = async () => {
    if (needs && !password) return setError('Type your password.')
    setError('')
    setBusy(true)
    try {
      await (await import('./data/firebase')).deleteAccount(password)
    } catch (e) {
      const { code } = e as { code?: string }
      setError(code === 'auth/invalid-credential' || code === 'auth/wrong-password' ? 'That password is not right.' : messageFor(e))
      setBusy(false)
    }
  }
  if (!open) return <LinkBtn onPress={start}>Delete my account</LinkBtn>
  return (
    <View style={s.box}>
      <T bold>Delete your account?</T>
      {alone ? (
        <>
          <T>You are the only admin. Make someone else an admin first, so Miss Milolo does not lose its numbers. Then you can delete your account here.</T>
          <Btn onPress={() => setOpen(false)}>Close</Btn>
        </>
      ) : busy ? <Working>Deleting your account…</Working> : (
        <>
          <T>This deletes your sign-in, your name and your email. It cannot be undone.</T>
          <T small tone="muted">Sales, expenses and receipts stay, because they belong to Miss Milolo. Your name is not on them.</T>
          {needs && <Field id="delete-password" label="Your password" secureTextEntry autoCapitalize="none" autoComplete="current-password" value={password} onChangeText={setPassword} onSubmitEditing={remove} />}
          {error !== '' && <T tone="danger" role="alert">{error}</T>}
          <View style={s.two}>
            <Btn style={s.half} onPress={() => setOpen(false)}>Keep it</Btn>
            <Btn danger style={s.half} onPress={remove}>Delete it</Btn>
          </View>
        </>
      )}
    </View>
  )
}
