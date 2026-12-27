// Reads a receipt picture or a voice recording for people who are on the team list. Nothing is kept here.
import { GoogleGenAI } from '@google/genai'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/https'
import { ANSWER, question } from './ask.js'
import { budget, cost } from './budget.js'

const project = process.env.GCLOUD_PROJECT ?? process.env.GOOGLE_CLOUD_PROJECT
const db = getFirestore(initializeApp({ projectId: project }))
const google = new GoogleGenAI({ enterprise: true, project, location: 'global' })
const money = budget(db)

export const readMoney = onCall({ region: 'us-east1', memory: '512MiB', maxInstances: 3, timeoutSeconds: 60 }, async ({ auth, data }) => {
  const email = auth?.token.email_verified && auth.token.email?.toLowerCase()
  if (!email || !(await db.doc(`members/${email}`).get()).exists) throw new HttpsError('permission-denied', 'Only for the team.')
  // The app asks this first, to know whether the reader is turned on.
  if (data?.from === 'hello') return { ready: await money.left() }

  const contents = question(data)
  if (!contents) throw new HttpsError('invalid-argument', 'That picture or recording cannot be read.')
  const settle = await money.take()
  if (!settle) throw new HttpsError('resource-exhausted', 'The reader used its money for this month.')
  try {
    const answer = await google.models.generateContent({
      model: 'gemini-3.8-flash',
      contents,
      config: { responseMimeType: 'application/json', responseJsonSchema: ANSWER, thinkingConfig: { thinkingLevel: 'LOW' }, maxOutputTokens: 16000 },
    })
    await settle(cost(answer.usageMetadata))
    return JSON.parse(answer.text)
  } catch (e) {
    // Google refused, so there is nothing to pay. After any other error the money stays set aside, to be safe.
    if (e?.status >= 400 && e.status < 500) await settle(0).catch(() => {})
    // The reason goes to the log of the project. What was read does not.
    console.error('reader', e?.status ?? '', String(e?.message).slice(0, 300))
    throw new HttpsError('unavailable', 'The reader did not answer.')
  }
})
