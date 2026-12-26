// Builds the app with sample numbers as one HTML file: dist-preview/index.html
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = 'dist-preview'
execSync(`npx expo export --platform web --output-dir ${out} --clear`, { stdio: 'inherit', env: { ...process.env, SAMPLE: 'yes' } })
const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name))
// Firebase is a separate file that the sample version never opens.
let js = readFileSync(files.find((f) => /index-\w+\.js$/.test(f)), 'utf8')
for (const f of files.filter((f) => /\.(jpg|png)$/.test(f))) {
  const type = f.endsWith('png') ? 'png' : 'jpeg'
  js = js.replaceAll(`"${f.slice(out.length).replaceAll('\\', '/')}"`, `"data:image/${type};base64,${readFileSync(f).toString('base64')}"`)
}
const html = readFileSync(`${out}/index.html`, 'utf8')
  .replace(/<script src=.*?<\/script>/g, '')
  .replace(/<link rel="(icon|apple-touch-icon)".*?>/g, '')
  .replace('</body>', () => `<script>${js.replaceAll('</script', '<\\/script')}</script></body>`)
writeFileSync(`${out}/index.html`, html)
