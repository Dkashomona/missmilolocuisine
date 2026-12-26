import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

const fileOf = (bytes: Uint8Array, name: string) => {
  const file = new File(Paths.cache, name)
  if (file.exists) file.delete()
  file.create()
  file.writeSync(bytes)
  return file
}
const kindOf = (name: string) =>
  name.endsWith('.csv') ? { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' } : { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' }

export const canShare = (_bytes: Uint8Array, _name: string) => true
export const sharesEverywhere = () => true
export const shareFile = (bytes: Uint8Array, name: string, _text: string) => shareAsync(fileOf(bytes, name).uri, { ...kindOf(name), dialogTitle: name })
/** The share screen also has a way to save the file. */
export const saveFile = (bytes: Uint8Array, name: string) => shareFile(bytes, name, '')
export async function openFile(bytes: Uint8Array, name: string) {
  const file = fileOf(bytes, name)
  try { await file.preview() } catch { await shareAsync(file.uri, kindOf(name)) }
}
