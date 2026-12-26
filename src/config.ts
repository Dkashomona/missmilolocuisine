import Constants from 'expo-constants'

type Settings = { apiKey: string; authDomain: string; projectId: string; storageBucket: string; appId: string }
const extra = Constants.expoConfig?.extra as { firebase?: Settings; localEmail?: string } | undefined

/** Empty until Firebase is set up in .env.local. */
export const settings = extra?.firebase
/** Set only when testing against Firebase on this computer. */
export const localEmail = __DEV__ ? extra?.localEmail : undefined
