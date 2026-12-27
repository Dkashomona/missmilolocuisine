// Website: an open page never changes by itself, so it asks now and then whether a newer one is online.
const mine = () => document.querySelector<HTMLScriptElement>('script[src*="/index-"]')?.src.split('/').pop()

export function watchVersion(tell: () => void) {
  const now = mine()
  if (!now || location.protocol !== 'https:') return () => {}
  let last = 0
  const look = async () => {
    if (document.hidden || Date.now() - last < 60_000) return
    last = Date.now()
    try {
      const page = await (await fetch('/', { cache: 'no-store' })).text()
      const newest = /index-\w+\.js/.exec(page)?.[0]
      if (newest && newest !== now) tell()
    } catch {
      // No signal: ask again later.
    }
  }
  const timer = setInterval(look, 5 * 60_000)
  document.addEventListener('visibilitychange', look)
  return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look) }
}
export const openNewest = () => location.reload()
