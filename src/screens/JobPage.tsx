import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { addDays, niceDay, niceMinutes, niceTime, prepStart } from '../dates'
import { dollars, percent } from '../money'
import { itemsOf, type DocKind } from '../messages'
import { askDropJob, jobMoney } from '../reports'
import type { Entry, Job } from '../types'
import { DateInput } from '../DateInput'
import { Btn, Card, Check, Columns, Facts, Field, Flat, Fold, Head, LineTools, Pill, Sure, s, T, Two } from '../ui'
import { SendSheet } from '../SendSheet'
import { EntryList } from './EntryList'

export function JobPage({ job, onBack, ...ctx }: Ctx & { job: Job; onBack: () => void }) {
  const { rows, today, save, openEntry, openJob } = ctx
  const m = jobMoney(job, rows.entries)
  const entries = rows.entries.filter((e) => e.jobId === job.id)
  const show = (title: string, kind: Entry['kind']) => () => ctx.openList({ title, pick: (e) => e.jobId === job.id && e.kind === kind })
  const start = job.time && job.prepMinutes ? prepStart(job.date, job.time, job.prepMinutes) : undefined
  const [sure, setSure] = useState(false)
  // What stays when the customer has paid everything.
  const final = job.price - m.spent
  const [send, setSend] = useState<DocKind>()
  const [text, setText] = useState('')
  const [day, setDay] = useState(addDays(job.date, -1))
  const [editing, setEditing] = useState('')

  const addReminder = () => {
    if (!text.trim() || !day) return
    const old = job.reminders.find((r) => r.id === editing)
    const next = { id: old?.id ?? newId(), text: text.trim(), date: day, done: old?.done ?? false }
    save('jobs', { ...job, reminders: old ? job.reminders.map((r) => (r === old ? next : r)) : [...job.reminders, next] })
    setText('')
    setEditing('')
  }
  const business = rows.business.find((b) => b.id === 'main')
  const facts: [string, string | undefined][] = [
    ['When', niceDay(job.date, today) + (job.time ? `, ${niceTime(job.time)}` : '')],
    ['Guests', String(job.guests)],
    ['Prep time', niceMinutes(job.prepMinutes)],
    ['Start prep', start && `${niceDay(start.day, today)}, ${niceTime(start.time)}`],
    ['Last payment due', m.owed > 0 && business?.finalDays ? niceDay(addDays(job.date, -business.finalDays), today) : undefined],
    ['Place', job.place],
    ['Phone', job.phone],
    ['Email', job.email],
  ]

  return (
    <>
      <Head>
        <Btn onPress={onBack}>All jobs</Btn>
        <View style={s.line}>
          <Flat icon="edit" onPress={() => openJob(job)}>Edit</Flat>
          <Flat icon="trash" danger onPress={() => setSure(true)}>Delete</Flat>
        </View>
      </Head>
      {sure && <Card><Sure ask={askDropJob(job, rows.entries)} onNo={() => setSure(false)} onYes={() => { ctx.dropJob(job); onBack() }} /></Card>}
      <View style={{ gap: 6 }}><T h1>{job.client}</T><Pill>{job.status}</Pill></View>
      <Columns left={<>
      <Card title="Money">
        <Facts rows={[
          { name: m.gain < 0 ? 'Loss so far' : 'Gain so far', value: dollars(Math.abs(m.gain)), tone: m.gain < 0 ? 'danger' : 'good' },
          { name: 'Received', value: dollars(m.sold), onPress: show(`Received from ${job.client}`, 'sale') },
          { name: 'Spent', value: dollars(m.spent), onPress: show(`Spent for ${job.client}`, 'expense') },
          { name: m.taxDue ? 'Price before tax' : 'Agreed price', value: job.price ? dollars(job.price) : 'Not set' },
          ...(m.taxDue ? [{ name: `Sales tax, ${percent(job.taxRate!)}`, value: dollars(m.taxDue) }, { name: 'Price with tax', value: dollars(m.total) }] : []),
          ...(m.tax ? [{ name: 'Tax received, not in the gain', value: dollars(m.tax) }] : []),
          ...(m.owed > 0 ? [{ name: 'Still to receive', value: dollars(m.owed), tone: 'warn' as const }, { name: final < 0 ? 'Loss when fully paid' : 'Gain when fully paid', value: dollars(Math.abs(final)), tone: final < 0 ? 'danger' as const : 'good' as const }] : []),
        ]} />
        <Two>
          <Btn main style={s.half} onPress={() => openEntry({ kind: 'sale', side: 'catering', jobId: job.id })}>Add payment</Btn>
          <Btn main style={s.half} onPress={() => openEntry({ kind: 'expense', side: 'catering', jobId: job.id })}>Add expense</Btn>
        </Two>
        {entries.length > 0 && <View><EntryList entries={entries} {...ctx} /></View>}
      </Card>
      <Card title="Send a PDF to the customer">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Btn style={{ flexGrow: 1 }} disabled={!job.price} onPress={() => setSend('Quote')}>Quote</Btn>
          <Btn style={{ flexGrow: 1 }} disabled={!job.price} onPress={() => setSend('Invoice')}>Invoice</Btn>
          <Btn style={{ flexGrow: 1 }} disabled={!m.sold} onPress={() => setSend('Receipt')}>Receipt</Btn>
        </View>
        {!job.price && <T small tone="muted">Set the price first, with "Edit".</T>}
        {!m.sold && <T small tone="muted">The receipt opens after the first payment.</T>}
      </Card>
      </>} right={<>
      <Fold title="Event">
        <Facts rows={facts.flatMap(([name, value]) => (value ? [{ name, value }] : []))} />
      </Fold>
      <Fold title="What they asked for" note={job.packageName}>{job.includes ? itemsOf(job.includes).map((x, i) => <T key={i}>• {x}</T>) : <T tone="muted">Nothing written yet.</T>}</Fold>
      {!!job.fees?.length && <Fold title="Extra items and fees"><Facts rows={job.fees.map((l) => ({ name: l.name, value: l.amount ? dollars(l.amount) : 'Included' }))} /></Fold>}
      {job.requests && <Fold title="Other wishes"><T>{job.requests}</T></Fold>}
      <Fold title="Job reminders">
        {[...job.reminders].sort((a, b) => a.date.localeCompare(b.date)).map((r, i) => (
          <View key={r.id} style={i > 0 && s.above}>
          <Check first checked={r.done} title={r.text} detail={niceDay(r.date, today)}
            onChange={() => save('jobs', { ...job, reminders: job.reminders.map((x) => (x.id === r.id ? { ...x, done: !x.done } : x)) }, true)} />
          <LineTools what={r.text} onEdit={() => { setText(r.text); setDay(r.date); setEditing(r.id) }} onDelete={() => save('jobs', { ...job, reminders: job.reminders.filter((x) => x.id !== r.id) })} />
          </View>
        ))}
        <Field id="reminder" label={editing ? 'Change reminder' : 'New reminder'} value={text} onChangeText={setText} onSubmitEditing={addReminder} />
        <View style={s.two}>
          <View style={s.half}><DateInput id="reminder-day" label="Reminder day" value={day} onChange={setDay} /></View>
          <Btn disabled={!text.trim() || !day} onPress={addReminder}>{editing ? 'Save' : 'Add'}</Btn>
        </View>
      </Fold>
      </>} />
      {send && <SendSheet kind={send} job={job} ctx={ctx} onClose={() => setSend(undefined)} />}
    </>
  )
}
