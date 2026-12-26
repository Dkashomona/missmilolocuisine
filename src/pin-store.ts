// The PIN never leaves this device and is kept scrambled. It is a lock on the screen, not a password for the data.
import { newSalt, scramble, secure } from './platform/secure'

export const TRIES = 5

interface Saved { salt: string; hash: string; left: number }

const keyFor = (email: string) => `pin:${email}`

export const hasPin = (email: string) => !!secure.get(keyFor(email))
export const clearPin = (email: string) => secure.remove(keyFor(email))

export async function savePin(email: string, pin: string) {
  const salt = await newSalt()
  secure.set(keyFor(email), JSON.stringify({ salt, hash: await scramble(pin, salt), left: TRIES } satisfies Saved))
}

/** Gives back the tries left. All of them means the PIN was right. */
export async function tryPin(email: string, pin: string) {
  const saved = JSON.parse(secure.get(keyFor(email)) || 'null') as Saved | null
  if (!saved || saved.left <= 0) return 0
  const left = (await scramble(pin, saved.salt)) === saved.hash ? TRIES : saved.left - 1
  secure.set(keyFor(email), JSON.stringify({ ...saved, left }))
  return left
}
