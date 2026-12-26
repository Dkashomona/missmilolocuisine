import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import type { Ctx } from '../App'
import { addDays, niceDay, niceTime, PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, dueReminders, inside, salesByMethod, totals } from '../reports'
import type { Entry } from '../types'
import { Bars, Btn, Check, color, Fold, Open, Pill, Ring, Row, s, Segments, T, Two } from '../ui'

const WORDS: Record<Period, string> = { Today: 'today', Week: 'this week', Month: 'this month' }

export function Home({ rows, today, save, openEntry, openList, goJob }: Ctx) {
  const [period, setPeriod] = useState<Period>('Week')
  const entries = between(rows.entries, periodRange(period, today))
  const all = totals(entries)
  const range = periodRange(period, today)
  const show = (title: string, pick: (e: Entry) => boolean) => openList({ title: `${title} ${WORDS[period]}`, pick: (e) => inside(e, range) && pick(e) })
  const sides = [
    ['Food truck', 'truck', totals(entries.filter((e) => e.side === 'truck'))],
    ['Catering', 'catering', totals(entries.filter((e) => e.side === 'catering'))],
  ] as const
  const methods = salesByMethod(entries)
  const due = dueReminders(rows.jobs, addDays(today, 1))
  const next = rows.jobs
    .filter((j) => j.date >= today && (j.status === 'Booked' || j.status === 'Asking'))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  const { width } = useWindowDimensions()
  const big = dollars(Math.abs(all.gain))
  return (
    <>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <LinearGradient colors={['#2b5566f0', '#142a3af0']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }}
        style={[s.between, { borderWidth: 1.5, borderColor: color.glow, borderRadius: 16, boxShadow: '0 0 22px #7ff0dc4d', padding: 18 }]}>
        <View style={{ flex: 1 }}>
          <T tone="muted">{all.gain < 0 ? 'Loss' : 'Gain'} {WORDS[period]}</T>
          <T num id="gain" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: Math.min(big.length > 9 ? 28 : 34, width / 13), lineHeight: 44, fontWeight: '800' }}>{big}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4, marginTop: 10 }}>
            <Part name="Sold" dot={color.good} value={dollars(all.sold)} onPress={() => show('Sold', (e) => e.kind === 'sale')} />
            <Part name="Spent" dot={color.gold} value={dollars(all.spent)} onPress={() => show('Spent', (e) => e.kind === 'expense')} />
          </View>
        </View>
        <Ring sold={all.sold} spent={all.spent} />
      </LinearGradient>
      <Two>
        <Btn gold style={s.half} onPress={() => openEntry({ kind: 'sale' })}>Add sale</Btn>
        <Btn gold style={s.half} onPress={() => openEntry({ kind: 'expense' })}>Add expense</Btn>
      </Two>
      {due.length > 0 && (
        <Fold title="Reminders" note={String(due.length)}>
          {due.map(({ job, reminder }, i) => (
            <Check key={reminder.id} first={!i} checked={false} title={reminder.text} late={reminder.date < today}
              detail={`${reminder.date < today ? 'Late, ' : ''}${niceDay(reminder.date, today)} · ${job.client}`}
              onChange={() => save('jobs', { ...job, reminders: job.reminders.map((r) => (r.id === reminder.id ? { ...r, done: true } : r)) })} />
          ))}
        </Fold>
      )}
      <Two>
        {sides.map(([name, side, t]) => (
          <Open key={name} label={`${name}, show the list`} onPress={() => show(name, (e) => e.side === side)} style={[s.card, s.half]}>
            <T h2>{name}<T tone="gold"> ›</T></T>
            <View>
              <T small tone="muted">{t.gain < 0 ? 'Loss' : 'Gain'}</T>
              <T num tone={t.gain < 0 ? 'danger' : 'good'}>{dollars(Math.abs(t.gain))}</T>
            </View>
            <T small tone="muted">Sold {dollars(t.sold)}{'\n'}Spent {dollars(t.spent)}</T>
          </Open>
        ))}
      </Two>
      <Fold title="How customers paid" note={WORDS[period]}>
        {methods.length ? <Bars rows={methods} format={dollars} onOpen={(m) => show(`${m} sales`, (e) => e.kind === 'sale' && e.method === m)} /> : <T tone="muted">No sales {WORDS[period]} yet.</T>}
      </Fold>
      <Fold title="Next catering jobs">
        {next.length ? next.map((j, i) => (
          <Row key={j.id} first={!i} title={j.client} detail={`${niceDay(j.date, today)}${j.time ? `, ${niceTime(j.time)}` : ''} · ${j.guests} guests`}
            right={<Pill>{j.status}</Pill>} onPress={() => goJob(j.id)} />
        )) : <T tone="muted">Nothing booked yet.</T>}
      </Fold>
    </>
  )
}

const Part = ({ name, dot, value, onPress }: { name: string; dot: string; value: string; onPress: () => void }) => (
  <Open label={`${name}, ${value}`} onPress={onPress}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: dot }} />
      <T small tone="muted">{name}<T small tone="gold"> ›</T></T>
    </View>
    <T num>{value}</T>
  </Open>
)
