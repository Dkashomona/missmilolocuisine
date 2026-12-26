// Stops a deploy that would put the sample version online.
import { existsSync } from 'node:fs'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const missing = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'APP_ID'].filter((k) => !process.env[`VITE_FIREBASE_${k}`])
if (missing.length || process.env.SAMPLE) {
  console.error(`Fill in .env.local first (see .env.example). Missing: ${missing.join(', ') || 'nothing, but SAMPLE is on'}`)
  process.exit(1)
}
