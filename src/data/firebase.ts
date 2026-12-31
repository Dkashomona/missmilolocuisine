import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail,
  signInWithEmailAndPassword, signOut, updateProfile, type User,
} from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, httpsCallable } from 'firebase/functions'
import { connectStorageEmulator, deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import { localEmail, settings } from '../config'
import { clearPin } from '../pin-store'
import { google, googleAgain, startAuth, startDb } from '../platform/firebase-start'
import type { CollectionName, Collections } from '../types'
import type { Answer, Question } from '../smart'
import type { Backend, Member, Person, Role, Team } from './backend'

const app = initializeApp(settings!)
const auth = startAuth(app)
const db = startDb(app)
const storage = getStorage(app)
const functions = getFunctions(app, 'us-east1')
const readMoney = httpsCallable<Question | { from: 'hello' }, Answer & { ready?: boolean }>(functions, 'readMoney', { timeout: 65_000 })

if (localEmail) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  connectStorageEmulator(storage, '127.0.0.1', 9199)
  connectFunctionsEmulator(functions, '127.0.0.1', 5001)
}

export const signInGoogle = () => google(auth, localEmail)
export const leave = () => signOut(auth)
export const signInEmail = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password)
export const sendReset = (email: string) => sendPasswordResetEmail(auth, email)
export const sendVerification = () => sendEmailVerification(auth.currentUser!)
export async function createAccount(name: string, email: string, password: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(user, { displayName: name })
  await sendEmailVerification(user)
}

const emailOf = (user: User) => (user.email ?? '').toLowerCase()

export const hasPassword = () => !!auth.currentUser?.providerData.some((p) => p.providerId === 'password')

/** Deletes the sign-in and everything kept about the person. The numbers belong to the business and stay. */
export async function deleteAccount(password: string) {
  const user = auth.currentUser!
  const email = emailOf(user)
  // Firebase only deletes an account right after its owner signed in again.
  if (hasPassword()) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password))
  else await googleAgain(user, localEmail)
  if (user.emailVerified) {
    await user.getIdToken(true)
    await writeBatch(db).delete(doc(db, 'members', email)).delete(doc(db, 'requests', email)).commit()
  }
  await deleteUser(user)
  clearPin(email)
}

/** Asks the admin to let the signed-in person in. */
export function askToJoin() {
  const user = auth.currentUser!
  const name = (user.displayName || emailOf(user)).slice(0, 80)
  return setDoc(doc(db, 'requests', emailOf(user)), { name, at: serverTimestamp() })
}

export type Access =
  | { at: 'signed-out' }
  | { at: 'verify'; email: string }
  | { at: 'ask'; email: string; asked: boolean }
  | { at: 'ready'; backend: Backend }
  | { at: 'error' }

/** Follows who is signed in and whether they are on the team, so an approval opens the app by itself. */
export function watchAccess(next: (access: Access) => void) {
  let turn = 0
  let stopMember = () => {}
  let stopRequest = () => {}
  let slow: ReturnType<typeof setTimeout> | undefined
  const clear = () => {
    turn++
    clearTimeout(slow)
    stopMember()
    stopRequest()
  }
  const check = async (user: User | null) => {
    clear()
    const mine = turn
    if (!user) return next({ at: 'signed-out' })
    const email = emailOf(user)
    if (!user.emailVerified) return next({ at: 'verify', email })
    try {
      // The sign-in ticket can be older than the verification, and the security rules read the ticket.
      const ticket = await user.getIdTokenResult()
      if (!ticket.claims.email_verified) await user.getIdToken(true)
    } catch {
      // No signal: go on with what this device has saved.
    }
    if (mine !== turn) return
    const fail = () => next({ at: 'error' })
    let role: Role | undefined
    let outside = false
    // Also hears when a saved answer is confirmed by the server, or "not on the team" would stay a guess.
    stopMember = onSnapshot(doc(db, 'members', email), { includeMetadataChanges: true }, (member) => {
      clearTimeout(slow)
      if (member.exists()) {
        stopRequest()
        const now: Role = member.data().role === 'admin' ? 'admin' : 'staff'
        if (now !== role) next({ at: 'ready', backend: backendFor(user, now) })
        role = now
        outside = false
        return
      }
      role = undefined
      if (member.metadata.fromCache) {
        slow = setTimeout(fail, 5000)
        return
      }
      if (outside) return
      outside = true
      stopRequest()
      stopRequest = onSnapshot(doc(db, 'requests', email), (r) => next({ at: 'ask', email, asked: r.exists() }), fail)
    }, fail)
  }
  const stopAuth = onAuthStateChanged(auth, check)
  return {
    stop() {
      stopAuth()
      clear()
    },
    /** Looks again after the person opened the link in their email. */
    async recheck() {
      await auth.currentUser?.reload()
      if (auth.currentUser?.emailVerified) await check(auth.currentUser)
      return !!auth.currentUser?.emailVerified
    },
  }
}

const team: Team = {
  watch(next, fail) {
    let members: Member[] | undefined
    let asking: Person[] | undefined
    const tell = () => members && asking && next({ members, asking })
    const stops = [
      onSnapshot(collection(db, 'members'), (snap) => {
        members = snap.docs.map((d) => ({ email: d.id, name: d.data().name ?? '', role: d.data().role === 'admin' ? 'admin' : 'staff' }))
        tell()
      }, fail),
      onSnapshot(collection(db, 'requests'), (snap) => {
        asking = snap.docs.map((d) => ({ email: d.id, name: d.data().name ?? '' }))
        tell()
      }, fail),
    ]
    return () => stops.forEach((stop) => stop())
  },
  set({ email, name, role }) {
    return writeBatch(db).set(doc(db, 'members', email), { name, role }).delete(doc(db, 'requests', email)).commit()
  },
  remove: (email) => deleteDoc(doc(db, 'members', email)),
  decline: (email) => deleteDoc(doc(db, 'requests', email)),
}

function backendFor(user: User, role: Role): Backend {
  let ready: Promise<boolean> | undefined
  return {
    sample: false,
    role,
    name: user.displayName || emailOf(user),
    email: emailOf(user),
    watch<K extends CollectionName>(name: K, next: (rows: Collections[K][]) => void, fail: (e: Error) => void) {
      return onSnapshot(
        collection(db, name),
        (snap) => next(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Collections[K])),
        fail,
      )
    },
    put: (name, row) => setDoc(doc(db, name, row.id), row),
    remove: (name, id) => deleteDoc(doc(db, name, id)),
    removeJob(job, money) {
      const batch = writeBatch(db)
      for (const e of money) batch.delete(doc(db, 'entries', e.id))
      return batch.delete(doc(db, 'jobs', job.id)).commit()
    },
    putJob(job, money) {
      const batch = writeBatch(db)
      for (const e of money) batch.set(doc(db, 'entries', e.id), e)
      return batch.set(doc(db, 'jobs', job.id), job).commit()
    },
    putSeveral(entries, stores) {
      const batch = writeBatch(db)
      for (const x of stores) batch.set(doc(db, 'stores', x.id), x)
      for (const e of entries) batch.set(doc(db, 'entries', e.id), e)
      return batch.commit()
    },
    removeSeveral(entries) {
      const batch = writeBatch(db)
      for (const e of entries) batch.delete(doc(db, 'entries', e.id))
      return batch.commit()
    },
    async savePhoto(id, picture) {
      const path = `receipts/${id}.jpg`
      const blob = await (await fetch(picture)).blob()
      await uploadBytes(ref(storage, path), blob, { contentType: 'image/jpeg' })
      return path
    },
    photoUrl: (path) => getDownloadURL(ref(storage, path)),
    removePhoto: (path) => deleteObject(ref(storage, path)),
    reader: {
      ready() {
        ready ??= readMoney({ from: 'hello' }).then((r) => r.data.ready === true, () => { ready = undefined; return false })
        return ready
      },
      read: async (q) => (await readMoney(q)).data,
    },
    team: role === 'admin' ? team : undefined,
    signOut: leave,
  }
}
