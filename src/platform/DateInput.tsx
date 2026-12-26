import { createElement } from 'react'
import { inputLook } from '../ui'

/** Website: the browser's own day and time picker. */
export function DateInput({ id, label, mode = 'date', value, onChange }: {
  id: string; label: string; mode?: 'date' | 'time'; value: string; onChange: (v: string) => void
}) {
  return createElement('input', {
    id, type: mode, value, 'aria-label': label,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: { ...inputLook, padding: '10px 12px', fontFamily: 'system-ui, sans-serif', boxSizing: 'border-box', width: '100%', colorScheme: 'dark', borderStyle: 'solid', appearance: 'none' },
  })
}
