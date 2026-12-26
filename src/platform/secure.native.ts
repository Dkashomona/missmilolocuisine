import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'

// The phone's safe storage only takes letters, numbers, dots, dashes and underscores in a name.
const clean = (key: string) => key.replace(/[^\w.-]/g, (c) => `_${c.charCodeAt(0)}_`)

export const secure = {
  get: (key: string) => SecureStore.getItem(clean(key)),
  set: (key: string, value: string) => SecureStore.setItem(clean(key), value),
  remove(key: string) {
    // Emptied at once, because the real removal finishes a moment later.
    SecureStore.setItem(clean(key), '')
  },
}

export const newSalt = async () => randomUUID()
export const scramble = (pin: string, salt: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`)
