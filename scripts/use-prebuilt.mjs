// Copies prebuilt/ to dist/ and fills in the API key from .env.local. Needs only Node.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const key = readFileSync('.env.local', 'utf8').match(/^VITE_FIREBASE_API_KEY=(\S+)/m)?.[1]
if (!key) {
  console.error('VITE_FIREBASE_API_KEY is missing from .env.local')
  process.exit(1)
}
rmSync('dist', { recursive: true, force: true })
cpSync('prebuilt', 'dist', { recursive: true })
let filled = 0
for (const name of readdirSync('dist/assets')) {
  const path = `dist/assets/${name}`
  const text = readFileSync(path, 'utf8')
  if (!text.includes('__API_KEY__')) continue
  writeFileSync(path, text.replaceAll('__API_KEY__', key))
  filled++
}
if (!filled) {
  console.error('The prebuilt site has no place for the API key. Run scripts/make-prebuilt.sh again.')
  process.exit(1)
}
console.log('dist/ is ready to publish')
