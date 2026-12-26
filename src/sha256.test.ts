import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { sha256 } from './sha256'

it('gives the same answer as the real one, for every length around a block', () => {
  for (let n = 0; n < 200; n++) {
    const text = 'é4:'.repeat(n)
    expect(sha256(text)).toBe(createHash('sha256').update(text).digest('hex'))
  }
})
