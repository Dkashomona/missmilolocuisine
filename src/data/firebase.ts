import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, type User,
} from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, initializeFirestore, onSnapshot, persistentLocalCache,
  persistentMultipleTabManager, setDoc,
} from 'firebase/firestore'
import { connectStorageEmulator, deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import type { CollectionName, Collections } from '../types'
import type { Backend, Role } from './backend'

const env = import.meta.env
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  appId: env.VITE_FIREBASE_APP_ID,
})
const auth = getAuth(app)
// The cache keeps the app usable at an event with no signal; changes are sent later.
const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
const storage = getStorage(app)

// `npm run dev:local` runs against Firebase on this computer. Left out of real builds.
const LOCAL = env.DEV && env.VITE_LOCAL_FIREBASE === 'yes'
if (LOCAL) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
}

export const watchUser = (next: (user: User | null) => void) => onAuthStateChanged(auth, next)
export const signIn = () =>
  LOCAL
    ? signInWithCredential(auth, GoogleAuthProvider.credential(
        JSON.stringify({ sub: 'local', email: env.VITE_LOCAL_EMAIL ?? 'admin@example.com', email_verified: true }),
      ))
    : signInWithPopup(auth, new GoogleAuthProvider())
export const leave = () => signOut(auth)

/** Null when this person is not on the team list. */
export async function backendFor(user: User): Promise<Backend | null> {
  const member = await getDoc(doc(db, 'members', (user.email ?? '').toLowerCase()))
  if (!member.exists()) return null
  return {
    sample: false,
    role: (member.data().role === 'admin' ? 'admin' : 'staff') satisfies Role,
    name: user.displayName ?? user.email ?? '',
    watch<K extends CollectionName>(name: K, next: (rows: Collections[K][]) => void, fail: (e: Error) => void) {
      return onSnapshot(
        collection(db, name),
        (snap) => next(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Collections[K])),
        fail,
      )
    },
    put: (name, row) => setDoc(doc(db, name, row.id), row),
    remove: (name, id) => deleteDoc(doc(db, name, id)),
    async savePhoto(id, picture) {
      const path = `receipts/${id}.jpg`
      await uploadBytes(ref(storage, path), picture, { contentType: 'image/jpeg' })
      return path
    },
    photoUrl: (path) => getDownloadURL(ref(storage, path)),
    removePhoto: (path) => deleteObject(ref(storage, path)),
    signOut: leave,
  }
}
