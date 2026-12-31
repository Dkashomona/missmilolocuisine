// Website: the browser keeps the numbers, so the app works without signal and sends changes later.
import { getAuth, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, signInWithCredential, signInWithPopup, type Auth, type User } from 'firebase/auth'
import type { FirebaseApp } from 'firebase/app'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

export const startAuth = (app: FirebaseApp) => getAuth(app)
export const startDb = (app: FirebaseApp) =>
  initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
const local = (email: string) => GoogleAuthProvider.credential(JSON.stringify({ sub: 'local', email, email_verified: true }))
export const google = (auth: Auth, localEmail?: string) =>
  localEmail
    ? signInWithCredential(auth, local(localEmail))
    : signInWithPopup(auth, new GoogleAuthProvider())
/** Before an account is deleted, its owner shows again who they are. */
export const googleAgain = (user: User, localEmail?: string) =>
  localEmail ? reauthenticateWithCredential(user, local(localEmail)) : reauthenticateWithPopup(user, new GoogleAuthProvider())
