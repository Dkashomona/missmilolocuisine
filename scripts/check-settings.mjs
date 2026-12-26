// Stops a deploy that would put the sample version online.
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd())
const missing = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'APP_ID'].filter((k) => !env[`VITE_FIREBASE_${k}`])
if (missing.length) {
  console.error(`Fill in .env.local first (see .env.example). Missing: ${missing.join(', ')}`)
  process.exit(1)
}
