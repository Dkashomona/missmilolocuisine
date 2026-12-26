// Website. On phones, pdf-file.native.ts uses the phone's own share screen.
const fileOf = (bytes: Uint8Array, name: string) => new File([bytes as Uint8Array<ArrayBuffer>], name, { type: 'application/pdf' })

/** Phones can hand the PDF to WhatsApp or email. Computers mostly cannot, so there it is saved first. */
export function canShare(bytes: Uint8Array, name: string) {
  return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [fileOf(bytes, name)] })
}

export async function sharePdf(bytes: Uint8Array, name: string, text: string) {
  try {
    await navigator.share({ files: [fileOf(bytes, name)], text })
  } catch (e) {
    if ((e as Error).name !== 'AbortError') throw e
  }
}

export function savePdf(bytes: Uint8Array, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(fileOf(bytes, name))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export async function openPdf(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(fileOf(bytes, name))
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000)
  if (!window.open(url, '_blank')) savePdf(bytes, name)
}
