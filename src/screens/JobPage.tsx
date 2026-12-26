import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { addDays, niceDay, niceMinutes, niceTime, prepStart } from '../dates'
import { dollars } from '../money'
import { jobMoney } from '../reports'
import type { Job } from '../types'
import { DateInput } from '../platform/DateInput'
import { Btn, Card, Check, Facts, Field, Head, Pill, s, T, Two } from '../ui'
import { EntryList } from './EntryList'

export function JobPage({ job, onBack, ...ctx }: Ctx & { job: Job; onBack: () => void }) {
  const { rows, today, save, openEntry, openJob } = ctx
  const m = jobMoney(job, rows.entries)
  const entries = rows.entries.filter((e) => e.jobId === job.id)
  const start = job.time && job.prepMinutes ? prepStart(job.date, job.time, job.prepMinutes) : undefined
  const [text, setText] = useState('')
  const [day, setDay] = useState(addDays(job.date, -1))

  const addReminder = () => {
    if (!text.trim() || !day) return
    save('jobs', { ...job, reminders: [...job.reminders, { id: newId(), text: text.trim(), date: day, done: false }] })
    setText('')
  }
  const facts: [string, string | undefined][] = [
    ['When', niceDay(job.date, today) + (job.time ? `, ${niceTime(job.time)}` : '')],
    ['Guests', String(job.guests)],
    ['Prep time', niceMinutes(job.prepMinutes)],
    ['Start prep', start && `${niceDay(start.day, today)}, ${niceTime(start.time)}`],
    ['Place', job.place],
    ['Phone', job.phone],
  ]

  return (
    <>
      <Head>
        <Btn onPress={onBack}>All jobs</Btn>
        <Btn onPress={() => openJob(job)}>Change</Btn>
      </Head>
      <View style={{ gap: 6 }}><T h1>{job.client}</T><Pill>{job.status}</Pill></View>
      <Card title="Money">
        <Facts rows={[
          { name: m.gain < 0 ? 'Loss so far' : 'Gain so far', value: dollars(Math.abs(m.gain)), tone: m.gain < 0 ? 'danger' : 'good' },
          { name: 'Received', value: dollars(m.sold) },
          { name: 'Spent', value: dollars(m.spent) },
          { name: 'Agreed price', value: job.price ? dollars(job.price) : 'Not set' },
          ...(m.owed > 0 ? [{ name: 'Still to receive', value: dollars(m.owed), tone: 'warn' as const }] : []),
        ]} />
        <Two>
          <Btn gold style={s.half} onPress={() => openEntry({ kind: 'sale', side: 'catering', jobId: job.id })}>Add payment</Btn>
          <Btn gold style={s.half} onPress={() => openEntry({ kind: 'expense', side: 'catering', jobId: job.id })}>Add expense</Btn>
        </Two>
        {entries.length > 0 && <View><EntryList entries={entries} {...ctx} /></View>}
      </Card>
      <Card title="Event">
        <Facts rows={facts.flatMap(([name, value]) => (value ? [{ name, value }] : []))} />
      </Card>
      <Card title="What they asked for"><T tone={job.requests ? undefined : 'muted'}>{job.requests ?? 'Nothing written yet.'}</T></Card>
      <Card title="Reminders">
        {[...job.reminders].sort((a, b) => a.date.localeCompare(b.date)).map((r, i) => (
          <Check key={r.id} first={!i} checked={r.done} title={r.text} detail={niceDay(r.date, today)}
            onChange={() => save('jobs', { ...job, reminders: job.reminders.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)) })} />
        ))}
        <Field id="reminder" label="New reminder" value={text} onChangeText={setText} onSubmitEditing={addReminder} />
        <View style={s.two}>
          <View style={s.half}><DateInput id="reminder-day" label="Reminder day" value={day} onChange={setDay} /></View>
          <Btn disabled={!text.trim() || !day} onPress={addReminder}>Add</Btn>
        </View>
      </Card>
    </>
  )
}
