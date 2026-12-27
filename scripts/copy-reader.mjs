// The receipt reader runs in the browser, so receipts never leave the device to be read. Its files are copied next to the website after every install.
import { copyFileSync, mkdirSync } from 'node:fs'

const to = 'public/ocr'
mkdirSync(to, { recursive: true })
const copy = (from) => copyFileSync(`node_modules/${from}`, `${to}/${from.split('/').pop()}`)
copy('tesseract.js/dist/worker.min.js')
// The browser takes the fastest one it can run.
for (const kind of ['', '-simd', '-relaxedsimd']) copy(`tesseract.js-core/tesseract-core${kind}-lstm.wasm.js`)
copy('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')
