import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

const fileOf = (bytes: Uint8Array, name: string) => {
  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  file.writeSync(bytes)
  return file
}

export const canShare = (_bytes: Uint8Array, _name: string) => true
export const sharePdf = (bytes: Uint8Array, name: string, _text: string) =>
  shareAsync(fileOf(bytes, name).uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: name })
/** The share screen also has a way to save the file. */
export const savePdf = (bytes: Uint8Array, name: string) => sharePdf(bytes, name, '')
export async function openPdf(bytes: Uint8Array, name: string) {
  const file = fileOf(bytes, name)
  try { await file.preview() } catch { await shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' }) }
}
