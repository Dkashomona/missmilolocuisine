// Phones: the sign-in is remembered. Numbers are kept in memory while the app is open.
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { FirebaseApp } from 'firebase/app'
// @ts-expect-error Firebase's shared types leave this one out, but its phone build has it.
import { getReactNativePersistence, initializeAuth, type Auth, type User, type UserCredential } from 'firebase/auth'
import { initializeFirestore } from 'firebase/firestore'

export const startAuth = (app: FirebaseApp) => initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
export const startDb = (app: FirebaseApp) => initializeFirestore(app, { ignoreUndefinedProperties: true })
/** Google needs its own phone build; the button is hidden until then. */
export const google = (_auth: Auth, _localEmail?: string): Promise<UserCredential> => Promise.reject(new Error('Not on phones yet'))
export const googleAgain = (_user: User, _localEmail?: string): Promise<UserCredential> => Promise.reject(new Error('Not on phones yet'))
