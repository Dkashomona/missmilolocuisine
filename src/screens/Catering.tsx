import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { BusinessForm } from '../BusinessForm'
import { niceDay } from '../dates'
import { dollars, percent } from '../money'
import { askDropJob, jobMoney } from '../reports'
import { FeesForm } from '../FeesForm'
import { MENU_PACKAGES, withMenu } from '../menu'
import { itemsOf, packageLine } from '../messages'
import { Calendar } from './Calendar'
import { SideMoney } from './SideMoney'
import { PackageForm } from '../PackageForm'
import type { Job, Package } from '../types'
import { Btn, Card, Columns, Fold, Head, LineTools, Row, s, T } from '../ui'

export function Catering(ctx: Ctx) {
  const { rows, today, admin, save, drop, dropJob, openJob, goJob } = ctx
  const [pack, setPack] = useState<Package | 'new'>()
  const [details, setDetails] = useState(false)
  const [fees, setFees] = useState(false)
  const business = rows.business.find((b) => b.id === 'main')
  const close = () => setPack(undefined)
  const coming = rows.jobs.filter((j) => j.date >= today && j.status !== 'Cancelled' && j.status !== 'Done').sort((a, b) => a.date.localeCompare(b.date))
  const rest = rows.jobs.filter((j) => !coming.includes(j)).sort((a, b) => b.date.localeCompare(a.date))
  const list = (jobs: Job[]) => jobs.map((j, i) => {
    const m = jobMoney(j, rows.entries)
    return (
      <View key={j.id} style={i > 0 && s.above}>
      <Row first title={j.client} detail={`${niceDay(j.date, today)} · ${j.guests} guests · ${j.status}`} onPress={() => goJob(j.id)}
        right={<>
          <T num tone={m.gain < 0 ? 'danger' : 'good'}>{dollars(Math.abs(m.gain))}</T>
          <T small tone="muted">{m.gain < 0 ? 'loss' : 'gain'}{j.status === 'Done' ? '' : ' so far'}</T>
        </>} />
      <LineTools what={`${j.client}, ${niceDay(j.date, today)}`} ask={askDropJob(j, rows.entries)} onEdit={() => openJob(j)} onDelete={() => dropJob(j)} />
      </View>
    )
  })
  return (
    <>
      <Head><T h1>Catering</T><Btn main onPress={() => openJob()}>New job</Btn></Head>
      <Columns left={<>
      <SideMoney side="catering" ctx={ctx} />
      {!rows.jobs.length && <Card title="No catering jobs yet"><T tone="muted">Add one with the guests, what they asked for, and the prep time.</T></Card>}
      <Calendar {...ctx} />
      </>} right={<>
      {coming.length > 0 && <Fold title="Coming up" note={String(coming.length)}>{list(coming)}</Fold>}
      {rest.length > 0 && <Fold title="Past and cancelled" note={String(rest.length)} closed>{list(rest)}</Fold>}
      <Fold title="Packages" note={String(rows.packages.length)}>
        {[...rows.packages].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)).map((p, i) => (
          <View key={p.id} style={i > 0 && s.above}>
          <Row first faded={!p.active} title={p.name} detail={[!p.active && 'Hidden', itemsOf(p.includes).join(', ')].filter(Boolean).join(' · ')}
            onPress={admin ? () => setPack(p) : undefined} right={<T small bold style={{ maxWidth: 130, textAlign: 'right' }}>{packageLine(p)}</T>} />
          {admin && <LineTools what={p.name} ask={`Delete ${p.name}?`} onEdit={() => setPack(p)} onDelete={() => drop('packages', p)} />}
          </View>
        ))}
        {!rows.packages.length && <T tone="muted">{admin ? 'Write your menus here with a price. Then pick one when you make a job.' : 'The admin has not written any packages yet.'}</T>}
        {admin && !business?.extras && (
          <View style={{ gap: 6 }}>
            <Btn main onPress={() => { MENU_PACKAGES.forEach((p) => save('packages', p, true)); save('business', withMenu(business)) }}>Add our printed menu</Btn>
            <T small tone="muted">Adds Package 1, 2 and 3, the extra items, the fees and your policies. You can change everything after.</T>
          </View>
        )}
        {admin && <Btn onPress={() => setPack('new')}>New package</Btn>}
      </Fold>
      {admin && <Btn onPress={() => setFees(true)}>Extra items, fees and deposit</Btn>}
      {admin && <Btn onPress={() => setDetails(true)}>{`Business details and tax${business?.taxRate ? `, ${percent(business.taxRate)}` : ''}`}</Btn>}
      </>} />
      {fees && <FeesForm business={business} onClose={() => setFees(false)} onSave={(b) => { save('business', b); setFees(false) }} />}
      {details && <BusinessForm business={business} onClose={() => setDetails(false)} onSave={(b) => { save('business', b); setDetails(false) }} />}
      {pack && (
        <PackageForm pack={pack === 'new' ? undefined : pack} onClose={close}
          onSave={(p) => { save('packages', p); close() }} onDelete={(p) => { drop('packages', p); close() }} />
      )}
    </>
  )
}
