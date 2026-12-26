import { sha256 } from '../sha256'

// Website: kept in the browser. On phones, secure.native.ts uses the phone's own safe storage.
const memory = new Map<string, string>()

export const secure = {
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

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

export const newSalt = async () => hex(crypto.getRandomValues(new Uint8Array(16)))

export async function scramble(pin: string, salt: string) {
  // Missing on plain http, except on localhost. The PIN still only locks the screen there.
  if (!crypto.subtle) return sha256(`${salt}:${pin}`)
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', text.encode(pin), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: 200_000 }, key, 256)))
}
