// Website: the browser keeps the numbers, so the app works without signal and sends changes later.
import { getAuth, GoogleAuthProvider, signInWithCredential, signInWithPopup, type Auth } from 'firebase/auth'
import type { FirebaseApp } from 'firebase/app'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

export const startAuth = (app: FirebaseApp) => getAuth(app)
export const startDb = (app: FirebaseApp) =>
  initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
export const google = (auth: Auth, localEmail?: string) =>
  localEmail
    ? signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: 'local', email: localEmail, email_verified: true })))
    : signInWithPopup(auth, new GoogleAuthProvider())
