import type { Ctx } from '../App'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { jobMoney } from '../reports'
import type { Job } from '../types'
import { Btn, Card, Head, Row, T } from '../ui'

export function Catering({ rows, today, openJob, goJob }: Ctx) {
  const coming = rows.jobs.filter((j) => j.date >= today && j.status !== 'Cancelled' && j.status !== 'Done').sort((a, b) => a.date.localeCompare(b.date))
  const rest = rows.jobs.filter((j) => !coming.includes(j)).sort((a, b) => b.date.localeCompare(a.date))
  const list = (jobs: Job[]) => jobs.map((j, i) => {
    const m = jobMoney(j, rows.entries)
    return (
      <Row key={j.id} first={!i} title={j.client} detail={`${niceDay(j.date, today)} · ${j.guests} guests · ${j.status}`} onPress={() => goJob(j.id)}
        right={<>
          <T num tone={m.gain < 0 ? 'danger' : 'good'}>{dollars(Math.abs(m.gain))}</T>
          <T small tone="muted">{m.gain < 0 ? 'loss' : 'gain'}{j.status === 'Done' ? '' : ' so far'}</T>
        </>} />
    )
  })
  return (
    <>
      <Head><T h1>Catering</T><Btn gold onPress={() => openJob()}>New job</Btn></Head>
      {!rows.jobs.length && <Card title="No catering jobs yet"><T tone="muted">Add one with the guests, what they asked for, and the prep time.</T></Card>}
      {coming.length > 0 && <Card title="Coming up">{list(coming)}</Card>}
      {rest.length > 0 && <Card title="Past and cancelled">{list(rest)}</Card>}
    </>
  )
}
