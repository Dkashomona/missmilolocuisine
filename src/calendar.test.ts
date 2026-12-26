import { describe, expect, it } from 'vitest'
import { addMonths, busyText, dayInfo, monthWeeks } from './calendar'
import type { Job } from './types'

const job = (id: string, status: Job['status'], date = '2027-02-10'): Job => ({ id, client: id, date, guests: 1, prepMinutes: 0, price: 0, status, reminders: [] })

describe('calendar', () => {
  it('puts every day under its weekday', () => {
    expect(monthWeeks('2026-02-01')).toHaveLength(4)
    const weeks = monthWeeks('2026-05-01')
    expect(weeks).toHaveLength(6)
    expect(weeks[0].indexOf('2026-05-01')).toBe(5)
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect([addMonths('2026-12-01', 1), addMonths('2027-01-01', -1)]).toEqual(['2027-01-01', '2026-12-01'])
  })
  it('knows if a day is free', () => {
    const state = (jobs: Job[], off: string[] = []) => dayInfo('2027-02-10', { jobs, daysOff: off.map((id) => ({ id })) }).state
    expect(state([])).toBe('Free')
    expect(state([job('a', 'Cancelled'), job('b', 'Booked', '2027-02-11')])).toBe('Free')
    expect(state([job('a', 'Asking')])).toBe('Asking')
    expect(state([job('a', 'Asking'), job('b', 'Booked')])).toBe('Booked')
    expect(state([job('b', 'Booked')], ['2027-02-10'])).toBe('Not available')
  })
  it('warns about the other jobs of a day, not about the job itself', () => {
    const rows = { jobs: [job('Ada', 'Booked')], daysOff: [{ id: '2027-02-12', note: 'Truck event' }] }
    expect(busyText('2027-02-10', rows)).toBe('Already on this day: Ada (booked).')
    expect(busyText('2027-02-10', rows, 'Ada')).toBe('')
    expect(busyText('2027-02-12', rows)).toBe('This day is marked not available: Truck event.')
  })
})
