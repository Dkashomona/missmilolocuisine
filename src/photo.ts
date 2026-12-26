const LONGEST = 1800

/** Shrinks a phone picture so it uploads fast and stays readable. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((ok, no) =>
    canvas.toBlob((b) => (b ? ok(b) : no(new Error('This picture could not be read.'))), 'image/jpeg', 0.82),
  )
}
