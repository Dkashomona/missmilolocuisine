// Website. On phones, share-file.native.ts uses the phone's own share screen.
const fileOf = (bytes: Uint8Array, name: string) => new File([bytes as Uint8Array<ArrayBuffer>], name, { type: name.endsWith('.csv') ? 'text/csv' : 'application/pdf' })

/** Phones, and Chrome or Edge on Windows, can hand the file itself to WhatsApp or email. */
export const canShare = (bytes: Uint8Array, name: string) => !!navigator.canShare?.({ files: [fileOf(bytes, name)] })
/** On a computer the share screen may not list the app you need, so the other way stays there too. */
export const sharesEverywhere = () => matchMedia('(pointer: coarse)').matches

export async function shareFile(bytes: Uint8Array, name: string, text: string) {
  try {
    await navigator.share({ files: [fileOf(bytes, name)], text })
  } catch (e) {
    if ((e as Error).name !== 'AbortError') throw e
  }
}

export function saveFile(bytes: Uint8Array, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(fileOf(bytes, name))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export async function openFile(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(fileOf(bytes, name))
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60_000)
  if (!window.open(url, '_blank')) saveFile(bytes, name)
}
