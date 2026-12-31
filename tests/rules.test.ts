import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { getBytes, ref, uploadBytes } from 'firebase/storage'
import { afterAll, beforeAll, describe, it } from 'vitest'

let env: RulesTestEnvironment
const as = (email: string, verified = true) => env.authenticatedContext(email, { email, email_verified: verified })
const entry = { id: 'e', kind: 'sale', side: 'truck', date: '2026-12-26', amount: 1200, method: 'Cash', createdAt: 1 }
const jpg = { contentType: 'image/jpeg' }
const bytes = new Uint8Array([1, 2, 3])

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-missmilolo',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  })
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'members/boss@x.com'), { role: 'admin' })
    await setDoc(doc(c.firestore(), 'members/cook@x.com'), { role: 'staff' })
  })
})
afterAll(() => env.cleanup())

describe('who can see and change the numbers', () => {
  it('lets the team record money', async () => {
    const db = as('cook@x.com').firestore()
    await assertSucceeds(setDoc(doc(db, 'entries/e'), entry))
    await assertSucceeds(getDoc(doc(db, 'entries/e')))
    await assertSucceeds(deleteDoc(doc(db, 'entries/e')))
  })
  it('keeps everyone else out', async () => {
    for (const c of [env.unauthenticatedContext(), as('stranger@x.com'), as('boss@x.com', false)]) {
      await assertFails(getDoc(doc(c.firestore(), 'entries/e')))
      await assertFails(setDoc(doc(c.firestore(), 'jobs/j'), { client: 'x' }))
    }
  })
  it('lets nobody put themselves on the team or change role', async () => {
    await assertFails(setDoc(doc(as('stranger@x.com').firestore(), 'members/stranger@x.com'), { role: 'admin' }))
    await assertFails(setDoc(doc(as('cook@x.com').firestore(), 'members/cook@x.com'), { role: 'admin' }))
    await assertSucceeds(getDoc(doc(as('cook@x.com').firestore(), 'members/cook@x.com')))
  })
  it('lets a new person ask once, only for themselves', async () => {
    const ask = () => ({ name: 'New', at: serverTimestamp() })
    const db = as('new@x.com').firestore()
    await assertFails(setDoc(doc(as('new@x.com', false).firestore(), 'requests/new@x.com'), ask()))
    await assertFails(setDoc(doc(db, 'requests/other@x.com'), ask()))
    await assertFails(setDoc(doc(db, 'requests/new@x.com'), { ...ask(), role: 'admin' }))
    await assertFails(setDoc(doc(db, 'requests/new@x.com'), { ...ask(), name: 'x'.repeat(81) }))
    await assertSucceeds(setDoc(doc(db, 'requests/new@x.com'), ask()))
    await assertSucceeds(getDoc(doc(db, 'requests/new@x.com')))
    await assertFails(getDocs(collection(db, 'requests')))
    await assertFails(getDoc(doc(db, 'entries/e')))
    await assertFails(getDocs(collection(as('cook@x.com').firestore(), 'requests')))
  })
  it('lets only an admin approve, change and remove people', async () => {
    const boss = as('boss@x.com').firestore()
    const cook = as('cook@x.com').firestore()
    await assertSucceeds(getDocs(collection(boss, 'requests')))
    await assertSucceeds(getDocs(collection(boss, 'members')))
    await assertFails(getDocs(collection(cook, 'members')))
    await assertFails(setDoc(doc(cook, 'members/new@x.com'), { name: 'New', role: 'staff' }))
    await assertFails(setDoc(doc(boss, 'members/new@x.com'), { name: 'New', role: 'owner' }))
    await assertSucceeds(
      writeBatch(boss).set(doc(boss, 'members/new@x.com'), { name: 'New', role: 'staff' }).delete(doc(boss, 'requests/new@x.com')).commit(),
    )
    const fresh = as('new@x.com').firestore()
    await assertSucceeds(getDoc(doc(fresh, 'entries/e')))
    await assertFails(setDoc(doc(fresh, 'members/new@x.com'), { name: 'New', role: 'admin' }))
    await assertSucceeds(deleteDoc(doc(boss, 'members/new@x.com')))
    await assertFails(getDoc(doc(fresh, 'entries/e')))
  })
  it('lets people delete their own account and nobody else', async () => {
    const add = (path: string, x: object) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), x))
    await add('members/gone@x.com', { role: 'staff' })
    await add('requests/gone@x.com', { name: 'Gone' })
    await assertFails(deleteDoc(doc(as('cook@x.com').firestore(), 'members/gone@x.com')))
    await assertFails(deleteDoc(doc(as('stranger@x.com').firestore(), 'requests/gone@x.com')))
    const db = as('gone@x.com').firestore()
    await assertSucceeds(writeBatch(db).delete(doc(db, 'members/gone@x.com')).delete(doc(db, 'requests/gone@x.com')).commit())
    await assertFails(getDoc(doc(db, 'entries/e')))
    // Also for someone who was never let in.
    const never = as('stranger@x.com').firestore()
    await assertSucceeds(writeBatch(never).delete(doc(never, 'members/stranger@x.com')).delete(doc(never, 'requests/stranger@x.com')).commit())
  })
  it('keeps an admin from changing their own role', async () => {
    const boss = as('boss@x.com').firestore()
    await assertFails(setDoc(doc(boss, 'members/boss@x.com'), { name: 'Boss', role: 'staff' }))
  })
  it('leaves the store list to the admin', async () => {
    const store = { id: 's', name: 'Market', active: true }
    await assertSucceeds(setDoc(doc(as('boss@x.com').firestore(), 'stores/s'), store))
    await assertFails(setDoc(doc(as('cook@x.com').firestore(), 'stores/s'), store))
    await assertSucceeds(getDoc(doc(as('cook@x.com').firestore(), 'stores/s')))
  })
  it('lets the team see packages and only the admin write them', async () => {
    const pack = { id: 'p', name: 'Feast', price: 2000, per: 'guest', active: true }
    await assertSucceeds(setDoc(doc(as('boss@x.com').firestore(), 'packages/p'), pack))
    await assertSucceeds(getDoc(doc(as('cook@x.com').firestore(), 'packages/p')))
    await assertFails(setDoc(doc(as('cook@x.com').firestore(), 'packages/p'), pack))
    await assertFails(getDoc(doc(as('stranger@x.com').firestore(), 'packages/p')))
  })
  it('lets the team see days off and only the admin set them', async () => {
    const boss = as('boss@x.com').firestore()
    const cook = as('cook@x.com').firestore()
    await assertSucceeds(setDoc(doc(boss, 'daysOff/2026-12-31'), { id: '2026-12-31', note: 'Family' }))
    await assertFails(setDoc(doc(boss, 'daysOff/soon'), { id: 'soon' }))
    await assertSucceeds(getDocs(collection(cook, 'daysOff')))
    await assertFails(deleteDoc(doc(cook, 'daysOff/2026-12-31')))
    await assertFails(getDoc(doc(as('stranger@x.com').firestore(), 'daysOff/2026-12-31')))
    await assertSucceeds(deleteDoc(doc(boss, 'daysOff/2026-12-31')))
  })
  it('lets the team read the business details and only the admin write them', async () => {
    await assertSucceeds(setDoc(doc(as('boss@x.com').firestore(), 'business/main'), { id: 'main', phone: '1' }))
    await assertSucceeds(getDoc(doc(as('cook@x.com').firestore(), 'business/main')))
    await assertFails(setDoc(doc(as('cook@x.com').firestore(), 'business/main'), { id: 'main', howToPay: 'me' }))
    await assertFails(getDoc(doc(as('stranger@x.com').firestore(), 'business/main')))
  })
  it('keeps bank balances and money taken out for the admin', async () => {
    const check = { id: 'c', date: '2026-12-26', bank: 100, cash: 0, cashApp: 0, venmo: 0, waiting: 0, createdAt: 1 }
    const move = { id: 'm', dir: 'out', date: '2026-12-26', amount: 100, reason: 'App fees', createdAt: 1 }
    const boss = as('boss@x.com').firestore()
    await assertSucceeds(setDoc(doc(boss, 'checks/c'), check))
    await assertSucceeds(setDoc(doc(boss, 'moves/m'), move))
    await assertSucceeds(getDocs(collection(boss, 'checks')))
    await assertFails(setDoc(doc(boss, 'checks/d'), { ...check, bank: 1.5 }))
    await assertFails(setDoc(doc(boss, 'moves/n'), { ...move, amount: -1 }))
    await assertSucceeds(setDoc(doc(boss, 'reasons/main'), { id: 'main', hidden: ['Tax'] }))
    for (const name of ['checks/c', 'moves/m', 'reasons/main']) {
      await assertFails(getDoc(doc(as('cook@x.com').firestore(), name)))
      await assertFails(deleteDoc(doc(as('cook@x.com').firestore(), name)))
    }
  })
  it('refuses broken amounts', async () => {
    const db = as('cook@x.com').firestore()
    for (const amount of [0, -5, 1.5, '12']) await assertFails(setDoc(doc(db, 'entries/bad'), { ...entry, amount }))
  })
})

describe('receipt photos', () => {
  it('can be added and opened by the team only', async () => {
    await assertSucceeds(uploadBytes(ref(as('cook@x.com').storage(), 'receipts/a.jpg'), bytes, jpg))
    await assertSucceeds(getBytes(ref(as('boss@x.com').storage(), 'receipts/a.jpg')))
    for (const c of [env.unauthenticatedContext(), as('stranger@x.com')]) {
      await assertFails(getBytes(ref(c.storage(), 'receipts/a.jpg')))
      await assertFails(uploadBytes(ref(c.storage(), 'receipts/b.jpg'), bytes, jpg))
    }
  })
  it('must be pictures, in the receipts folder', async () => {
    const s = as('cook@x.com').storage()
    await assertFails(uploadBytes(ref(s, 'receipts/c.html'), bytes, { contentType: 'text/html' }))
    await assertFails(uploadBytes(ref(s, 'other/c.jpg'), bytes, jpg))
  })
})
