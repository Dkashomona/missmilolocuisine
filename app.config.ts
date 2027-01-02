import type { ExpoConfig } from 'expo/config'

// The Firebase settings come from .env.local, which is never committed. Without it the app shows sample numbers.
const env = process.env
const sample = env.SAMPLE === 'yes' || !env.VITE_FIREBASE_PROJECT_ID

// A build for the stores without the settings would show sample numbers to everyone.
if (env.EAS_BUILD === 'true' && sample) throw new Error('The Firebase settings are missing in this build. Run: npx eas-cli env:push production')

const microphone = 'Say what you sold or spent, like "45 dollars at Walmart for food", and the app fills in the form.'

const config: ExpoConfig = {
  name: 'Miss Milolo',
  slug: 'missmilolocuisine',
  owner: 'dkashomona',
  scheme: 'missmilolo',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0d1a21',
  ios: {
    bundleIdentifier: 'org.missmilolo.money',
    // On an iPad it opens as a phone app.
    supportsTablet: false,
    config: { usesNonExemptEncryption: false },
    // Apple does not always read these from the libraries, so they are repeated here.
    privacyManifests: {
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults', NSPrivacyAccessedAPITypeReasons: ['CA92.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp', NSPrivacyAccessedAPITypeReasons: ['C617.1', '0A2A.1', '3B52.1'] },
        { NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace', NSPrivacyAccessedAPITypeReasons: ['E174.1', '85F4.1'] },
      ],
    },
  },
  android: {
    package: 'org.missmilolo.money',
    adaptiveIcon: { foregroundImage: './assets/android-icon.png', backgroundColor: '#8b0000' },
  },
  web: { favicon: './assets/favicon.png', output: 'single', bundler: 'metro' },
  plugins: [
    ['expo-splash-screen', { image: './assets/splash.png', imageWidth: 180, backgroundColor: '#0f2029' }],
    ['expo-secure-store', { faceIDPermission: false }],
    ['expo-image-picker', {
      photosPermission: 'Choose receipt photos, so the app can fill in your expense and keep the receipt with it.',
      cameraPermission: 'Take receipt photos, so the app can fill in your expense and keep the receipt with it.',
      // `false` here would also take away the reason that the voice button needs.
      microphonePermission: microphone,
    }],
    ['expo-audio', { microphonePermission: microphone }],
  ],
  extra: {
    // Not a secret: it only says which project on expo.dev builds the app.
    eas: { projectId: '47cbd293-32ee-49ea-9c73-050bcdf59c37' },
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
