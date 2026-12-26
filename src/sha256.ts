/**
 * SHA-256 as hex, for pages the browser does not count as secure, such as http://192.168.1.20:8081
 * while testing at home. There the browser's own version is missing.
 */
export function sha256(text: string) {
  const bytes = new TextEncoder().encode(text)
  const data = new DataView(new ArrayBuffer(Math.ceil((bytes.length + 9) / 64) * 64))
  bytes.forEach((b, i) => data.setUint8(i, b))
  data.setUint8(bytes.length, 0x80)
  data.setUint32(data.byteLength - 4, bytes.length * 8)

  // The constants are the first 32 bits after the point of the square and cube roots of the first primes.
  const primes: number[] = []
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n)
  const part = (n: number) => ((n - Math.floor(n)) * 2 ** 32) | 0
  const k = primes.map((p) => part(Math.cbrt(p)))
  const state = primes.slice(0, 8).map((p) => part(Math.sqrt(p)))

  const turn = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  const w = new Int32Array(64)
  for (let at = 0; at < data.byteLength; at += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = data.getInt32(at + i * 4)
      else {
        const [x, y] = [w[i - 15], w[i - 2]]
        w[i] = w[i - 16] + (turn(x, 7) ^ turn(x, 18) ^ (x >>> 3)) + w[i - 7] + (turn(y, 17) ^ turn(y, 19) ^ (y >>> 10))
      }
    }
    let [a, b, c, d, e, f, g, h] = state
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + k[i] + w[i]) | 0
      const t2 = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      ;[h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0]
    }
    ;[a, b, c, d, e, f, g, h].forEach((n, i) => { state[i] = (state[i] + n) | 0 })
  }
  return state.map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('')
}
