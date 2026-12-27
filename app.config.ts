import type { ExpoConfig } from 'expo/config'

// The Firebase settings come from .env.local, which is never committed. Without it the app shows sample numbers.
const env = process.env
const sample = env.SAMPLE === 'yes' || !env.VITE_FIREBASE_PROJECT_ID

const config: ExpoConfig = {
  name: 'Miss Milolo',
  slug: 'missmilolocuisine',
  scheme: 'missmilolo',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0f2029',
  ios: {
    bundleIdentifier: 'org.missmilolo.money',
    supportsTablet: true,
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: 'org.missmilolo.money',
    adaptiveIcon: { foregroundImage: './assets/android-icon.png', backgroundColor: '#8b0000' },
  },
  web: { favicon: './assets/favicon.png', output: 'single', bundler: 'metro' },
  plugins: [
    'expo-secure-store',
    ['expo-image-picker', {
      photosPermission: 'Choose receipt photos to keep with your expenses.',
      cameraPermission: 'Take receipt photos to keep with your expenses.',
      microphonePermission: false,
    }],
    ['expo-audio', { microphonePermission: 'Say what you spent, and the app fills in the form.' }],
  ],
  extra: {
    localEmail: env.LOCAL_EMAIL,
    firebase: sample ? undefined : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      appId: env.VITE_FIREBASE_APP_ID,
    },
  },
}

export default config
