import { expect, it, vi } from 'vitest'
import { question } from '../../functions/ask.js'
import { asText } from './file-text.native'

vi.mock('expo-file-system', () => ({
  File: class {
    constructor(private uri: string) {}
    get extension() { return this.uri.slice(this.uri.lastIndexOf('.')) }
    base64 = async () => 'AAAA\nBBBB'
  },
}))

it('sends what a phone saved in a form that the reader takes', async () => {
  const ask = (from: string, file: { data: string; type: string }) => question({ from, ...file, kind: 'expense', today: '2026-12-27' })
  expect(ask('photo', await asText('file:///cache/ImageManipulator/a.jpg'))).toBeTruthy()
  expect(ask('voice', await asText('file:///cache/Audio/recording.m4a'))).toBeTruthy()
  // This is what the phone app sent before.
  expect(ask('photo', { data: 'AAAA', type: 'application/octet-stream' })).toBeUndefined()
})
