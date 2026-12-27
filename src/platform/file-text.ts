/** A file on this device as text, and its type. */
export async function asText(uri: string): Promise<{ data: string; type: string }> {
  const blob = await (await fetch(uri)).blob()
  const url = await new Promise<string>((done, fail) => {
    const r = new FileReader()
    r.onload = () => done(String(r.result))
    r.onerror = () => fail(r.error)
    r.readAsDataURL(blob)
  })
  const type = url.slice(5, url.indexOf(',')).split(';')[0]
  return { data: url.slice(url.indexOf(',') + 1), type: { 'video/webm': 'audio/webm', 'video/mp4': 'audio/mp4', 'audio/x-m4a': 'audio/m4a' }[type] ?? type }
}
