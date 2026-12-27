import { File } from 'expo-file-system'

const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.mp4': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav' }

/** A file on this device as text, and its type. A phone does not say the type of its own files, so the end of the name tells it. */
export async function asText(uri: string): Promise<{ data: string; type: string }> {
  const file = new File(uri)
  return { data: (await file.base64()).replace(/\s/g, ''), type: TYPES[file.extension.toLowerCase()] ?? '' }
}
