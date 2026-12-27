import { useEffect, useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from './App'
import { niceDay } from './dates'
import { dollars, moneyInput } from './money'
import { EntryList } from './screens/EntryList'
import { Field, Row, Sheet, T, Working } from './ui'

const MOST = 30
const flat = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

/** Looks through jobs, stores, sales and expenses. Every typed word must be found. */
export function SearchSheet({ ctx, text, onText, onClose }: { ctx: Ctx; text: string; onText: (t: string) => void; onClose: () => void }) {
  const { rows, today, goJob, openList } = ctx
  // Waits until the typing stops, so the list does not jump on every letter.
  const [asked, setAsked] = useState(text)
  useEffect(() => {
    const timer = setTimeout(() => setAsked(text), 350)
    return () => clearTimeout(timer)
  }, [text])
  const words = flat(asked).split(/\s+/).filter(Boolean)
  const has = (...parts: (string | false | undefined)[]) => { const all = flat(parts.filter(Boolean).join(' ')); return words.every((w) => all.includes(w)) }
  const store = new Map(rows.stores.map((x) => [x.id, x.name]))
  const job = new Map(rows.jobs.map((x) => [x.id, x.client]))
  const jobs = words.length ? rows.jobs.filter((j) => has(j.client, j.phone, j.email, j.place, j.packageName, j.includes, j.requests, j.status)) : []
  const stores = words.length ? rows.stores.filter((x) => has(x.name, x.place)) : []
  const entries = words.length ? rows.entries.filter((e) => has(e.method, e.note, e.category, ...(e.items ?? []).flatMap((l) => [l.name, l.plain]), e.storeId && store.get(e.storeId), e.jobId && job.get(e.jobId), moneyInput(e.amount), dollars(e.amount), e.kind, e.side === 'truck' ? 'food truck' : 'catering')) : []
  const none = !jobs.length && !stores.length && !entries.length
  return (
    <Sheet title="Search" onClose={onClose}>
      <Field id="search" label="Name, store, item, note or amount" autoFocus autoCorrect={false} returnKeyType="search" placeholder="Like Kroger, Sarah or 114.48" value={text} onChangeText={onText} />
      {text.trim() !== '' && text !== asked ? <Working>Searching…</Working> : words.length > 0 && none && <T tone="muted" role="status">Nothing found for “{asked.trim()}”.</T>}
      {jobs.length > 0 && (
        <View><T h2>Catering jobs</T>
          {jobs.slice(0, MOST).map((j, i) => <Row key={j.id} first={!i} title={j.client} detail={`${niceDay(j.date, today)} · ${j.guests} guests`} right={<T small tone="muted">{j.status}</T>} onPress={() => { onClose(); goJob(j.id) }} />)}
        </View>
      )}
      {stores.length > 0 && (
        <View><T h2>Stores</T>
          {stores.slice(0, MOST).map((x, i) => <Row key={x.id} first={!i} title={x.name} detail={x.place} right={<T tone="main">›</T>} onPress={() => openList({ title: x.name, pick: (e) => e.storeId === x.id && e.kind === 'expense', empty: 'No purchases yet.' })} />)}
        </View>
      )}
      {entries.length > 0 && (
        <View><T h2>Sales and expenses</T>
          <EntryList {...ctx} entries={[...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, MOST)} />
          {entries.length > MOST && <T small tone="muted">These are the newest {MOST} of {entries.length}. Type more to find the right one.</T>}
        </View>
      )}
    </Sheet>
  )
}
