// The PIN never leaves this device and is kept scrambled. It is a lock on the screen, not a password for the data.
export const TRIES = 5

interface Saved { salt: string; hash: string; left: number }

const memory = new Map<string, string>()
const store = {
  get(key: string) {
    try { return localStorage.getItem(key) } catch { return memory.get(key) ?? null }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value) } catch { memory.set(key, value) }
  },
  remove(key: string) {
    try { localStorage.removeItem(key) } catch { memory.delete(key) }
  },
}
const keyFor = (email: string) => `pin:${email}`
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

async function scramble(pin: string, salt: string) {
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', text.encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: 200_000 }, key, 256)))
}

export const hasPin = (email: string) => store.get(keyFor(email)) !== null
export const clearPin = (email: string) => store.remove(keyFor(email))

export async function savePin(email: string, pin: string) {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  store.set(keyFor(email), JSON.stringify({ salt, hash: await scramble(pin, salt), left: TRIES } satisfies Saved))
}

/** Gives back the tries left. All of them means the PIN was right. */
export async function tryPin(email: string, pin: string) {
  const saved = JSON.parse(store.get(keyFor(email)) ?? 'null') as Saved | null
  if (!saved || saved.left <= 0) return 0
  const left = (await scramble(pin, saved.salt)) === saved.hash ? TRIES : saved.left - 1
  store.set(keyFor(email), JSON.stringify({ ...saved, left }))
  return left
}
