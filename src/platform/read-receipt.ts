// Website: reads the letters in a picture inside the browser. The picture is not sent anywhere for this.
export const canRead = () => location.protocol.startsWith('http')

let reader: ReturnType<typeof start> | undefined
const start = async () => {
  const { createWorker, PSM } = await import('tesseract.js')
  const from = `${location.origin}/ocr`
  const made = await createWorker('eng', 1, { workerPath: `${from}/worker.min.js`, corePath: from, langPath: from, workerBlobURL: false, errorHandler: () => {} })
  return async (picture: string) => {
    const texts: string[] = []
    // As one block, names stay on the line of their price. Looking for parts finds the store name on top better.
    for (const tessedit_pageseg_mode of [PSM.SINGLE_BLOCK, PSM.AUTO]) {
      await made.setParameters({ tessedit_pageseg_mode, preserve_interword_spaces: '1' })
      texts.push((await made.recognize(picture, { rotateAuto: true })).data.text)
    }
    return texts
  }
}

/** The letters of a receipt, read in two ways. */
export async function readText(picture: string) {
  reader ??= start()
  const late = new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), 90_000))
  try {
    return await Promise.race([reader.then((read) => read(picture)), late])
  } catch (e) {
    // The next try starts fresh.
    reader = undefined
    throw e
  }
}
