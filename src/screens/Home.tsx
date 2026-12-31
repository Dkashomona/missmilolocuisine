import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import type { Ctx } from '../App'
import { addDays, niceDay, niceTime, PERIODS, periodRange, type Period } from '../dates'
import { dollars } from '../money'
import { between, dueReminders, inside, salesByMethod, spendingBy, totals } from '../reports'
import { moneyNow } from '../bank'
import type { Entry, Place } from '../types'
import { Bars, Btn, Check, color, Columns, Drawing, Fold, Open, PAGE, Pill, Ring, Row, s, Segments, T, Two, useLaptop } from '../ui'
import { VoiceButton } from '../VoiceButton'

const WORDS: Record<Period, string> = { Today: 'today', Week: 'this week', Month: 'this month' }

export function Home({ rows, today, admin, save, openEntry, openList, openBank, goJob, fast }: Ctx) {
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

  const other = rows.moves.reduce((n, m) => n + (m.dir === 'in' && inside(m, range) ? m.amount : 0), 0)
  const { width } = useWindowDimensions()
  const big = dollars(Math.abs(all.gain))
  return (
    <Columns left={<>
      <View style={s.box}>
        {fast.voice
          ? <VoiceButton title="In a hurry?" hint={'Add a receipt photo, or hold and say "Sold 200 dollars cash"'} beside={<Scan onPress={fast.scan} />} onDone={fast.heard} onProblem={fast.problem} />
          : (
            <View style={s.between}>
              <View style={{ flex: 1 }}><T bold>In a hurry?</T><T small tone="muted">Add a receipt photo, and the app reads it</T></View>
              <Scan onPress={fast.scan} />
            </View>
          )}
      </View>
      <Segments label="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <LinearGradient colors={['#2b5566f0', '#142a3af0']} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }}
        style={{ borderWidth: 1.5, borderColor: color.glow, borderRadius: 16, boxShadow: '0 0 22px #7ff0dc4d', padding: 18, gap: 16 }}>
        {admin && <Holding money={moneyNow(rows.entries, rows.moves, rows.checks, today)} today={today} onPress={() => openBank(true)} />}
        <View style={s.between}>
          <View style={{ flex: 1 }}>
            <T tone="muted">{all.gain < 0 ? 'Loss' : 'Gain'} {WORDS[period]}</T>
            <T num id="gain" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: Math.min(big.length > 9 ? 28 : 34, width / 13), lineHeight: 44, fontWeight: '800' }}>{big}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4, marginTop: 10 }}>
              <Part name="Sold" dot={color.good} value={dollars(all.sold)} onPress={() => show('Sold', (e) => e.kind === 'sale')} />
              <Part name="Spent" dot={color.spent} value={dollars(all.spent)} onPress={() => show('Spent', (e) => e.kind === 'expense')} />
              {other > 0 && <Part name="Other money" dot={color.gold} value={dollars(other)} onPress={() => openBank()} />}
              {all.tax > 0 && <Part name="Tax" dot={color.muted} value={dollars(all.tax)} onPress={() => show('Sales with tax', (e) => !!e.tax)} />}
            </View>
          </View>
          <Ring sold={all.sold - all.tax} spent={all.spent} />
        </View>
      </LinearGradient>
      <Two>
        <Btn main style={s.half} onPress={() => openEntry({ kind: 'sale' })}>Add sale</Btn>
        <Btn main style={s.half} onPress={() => openEntry({ kind: 'expense' })}>Add expense</Btn>
      </Two>
    </>} right={<>
      {due.length > 0 && (
        <Fold title="Reminders" note={String(due.length)}>
          {due.map(({ job, reminder }, i) => (
            <Check key={reminder.id} first={!i} checked={false} title={reminder.text} late={reminder.date < today}
              detail={`${reminder.date < today ? 'Late, ' : ''}${niceDay(reminder.date, today)} · ${job.client}`}
              onChange={() => save('jobs', { ...job, reminders: job.reminders.map((r) => (r.id === reminder.id ? { ...r, done: true } : r)) }, true)} />
          ))}
        </Fold>
      )}
      <Two>
        {sides.map(([name, side, t]) => (
          <Open key={name} label={`${name}, show the list`} onPress={() => show(name, (e) => e.side === side)} style={[s.card, s.half]}>
            <T h2>{name}<T tone="main"> ›</T></T>
            <View>
              <T small tone="muted">{t.gain < 0 ? 'Loss' : 'Gain'}</T>
              <T num tone={t.gain < 0 ? 'danger' : 'good'}>{dollars(Math.abs(t.gain))}</T>
            </View>
            <T small tone="muted">Sold {dollars(t.sold)}{'\n'}Spent {dollars(t.spent)}</T>
          </Open>
        ))}
      </Two>
      <Fold title="What you spent on" note={WORDS[period]}>
        {all.spent ? <Bars rows={spendingBy(entries, (e) => e.category ?? 'Other')} format={dollars} onOpen={(c) => show(c, (e) => e.kind === 'expense' && (e.category ?? 'Other') === c)} /> : <T tone="muted">Nothing spent {WORDS[period]} yet.</T>}
      </Fold>
      <Fold title="How customers paid" note={WORDS[period]}>
        {methods.length ? <Bars rows={methods} format={dollars} onOpen={(m) => show(`${m} sales`, (e) => e.kind === 'sale' && e.method === m)} /> : <T tone="muted">No sales {WORDS[period]} yet.</T>}
      </Fold>
      <Fold title="Next catering jobs">
        {next.length ? next.map((j, i) => (
          <Row key={j.id} first={!i} title={j.client} detail={`${niceDay(j.date, today)}${j.time ? `, ${niceTime(j.time)}` : ''} · ${j.guests} guests`}
            right={<Pill>{j.status}</Pill>} onPress={() => goJob(j.id)} />
        )) : <T tone="muted">Nothing booked yet.</T>}
      </Fold>
    </>} />
  )
}

const Scan = ({ onPress }: { onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel="Add a receipt photo" onPress={onPress}
    style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff14', borderWidth: 1.5, borderColor: color.main, opacity: pressed ? 0.6 : 1 })}>
    <Drawing icon="camera" ink={color.main} size={26} />
  </Pressable>
)

/** The most important numbers: the last money count, and what was typed in for the days after it. Only the admin sees them. */
const Holding = ({ money: { count, now, changed }, today, onPress }: { money: ReturnType<typeof moneyNow>; today: string; onPress: () => void }) => {
  const laptop = useLaptop()
  const { width } = useWindowDimensions()
  // An amount below zero only says that money was never counted, so it is not shown.
  const known = (p: Place) => (now[p] > 0 || (now[p] === 0 && count) ? dollars(now[p]) : '–')
  const places = ([['bank', 'In the bank'], ['cash', 'Cash'], ['cashApp', 'Cash App'], ['venmo', 'Venmo'], ['waiting', 'DoorDash, Square']] as const).filter(([p], i) => i < 2 || now[p] > 0)
  const longest = Math.max(...places.map(([p]) => known(p).length))
  // Half of the card, so the whole amount always shows.
  const size = Math.min(28, ((laptop ? (Math.min(width, PAGE) - 48) / 2 : Math.min(width, 720)) - 116) / 2 / longest / 0.62)
  const some = count || places.some(([p]) => now[p] > 0)
  const rows = places.flatMap((_, i) => (i % 2 ? [] : [places.slice(i, i + 2)]))
  return (
    <Open label={some ? places.map(([p, name]) => `${name} ${known(p)}`).join(', ') : 'Type what is in the bank and in cash'} onPress={onPress}
      style={{ borderWidth: 2, borderColor: color.gold, borderRadius: 14, backgroundColor: '#0a1a22cc', boxShadow: '0 0 24px #f0c465a6', padding: 14, gap: 6 }}>
      {rows.map((row) => (
        <Two key={row[0][0]}>
          {row.map(([p, name]) => (
            <View key={p} style={s.half}>
              <T bold style={{ color: color.gold }}>{name}</T>
              <T num style={{ fontSize: size, lineHeight: 36, fontWeight: '800', color: '#fff3cf', textShadowColor: '#f0c465cc', textShadowRadius: 14, textShadowOffset: { width: 0, height: 0 } }}>{known(p)}</T>
            </View>
          ))}
        </Two>
      ))}
      <T small tone="muted">
        {count ? `Counted ${lower(niceDay(count.date, today))}${changed ? ', with what was typed in since' : ''}` : some ? 'From what was typed in. Count your bank and cash here' : 'Type your bank and cash here'}<T small tone="main"> ›</T>
      </T>
    </Open>
  )
}
/** "Today" and "Yesterday" become small in the middle of a sentence; "Sat, Dec 26" does not. */
const lower = (day: string) => (/^(Today|Yesterday|Tomorrow)$/.test(day) ? day.toLowerCase() : day)

const Part = ({ name, dot, value, onPress }: { name: string; dot: string; value: string; onPress: () => void }) => (
  <Open label={`${name}, ${value}`} onPress={onPress}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: dot }} />
      <T small tone="muted">{name}<T small tone="main"> ›</T></T>
    </View>
    <T num>{value}</T>
  </Open>
)
