import { expect, it } from 'vitest'
import { clearPin, hasPin, savePin, TRIES, tryPin } from './pin-store'

it('opens with the right PIN, counts wrong ones and then stops', async () => {
  await savePin('a@x.com', '1234')
  expect(await tryPin('a@x.com', '0000')).toBe(TRIES - 1)
  expect(await tryPin('a@x.com', '1234')).toBe(TRIES)
  for (let i = 1; i <= TRIES; i++) expect(await tryPin('a@x.com', '9999')).toBe(TRIES - i)
  expect(await tryPin('a@x.com', '1234')).toBe(0)
  clearPin('a@x.com')
  expect(hasPin('a@x.com')).toBe(false)
})
