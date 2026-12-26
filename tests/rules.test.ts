import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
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
  it('leaves the store list to the admin', async () => {
    const store = { id: 's', name: 'Market', active: true }
    await assertSucceeds(setDoc(doc(as('boss@x.com').firestore(), 'stores/s'), store))
    await assertFails(setDoc(doc(as('cook@x.com').firestore(), 'stores/s'), store))
    await assertSucceeds(getDoc(doc(as('cook@x.com').firestore(), 'stores/s')))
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
