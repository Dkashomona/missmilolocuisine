import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AccountSheet, type TeamList } from './AccountSheet'
import type { Backend, Rows } from './data/backend'
import { toDay } from './dates'
import { withTax } from './reports'
import { EntryForm, type EntryDraft } from './EntryForm'
import { ListSheet, type ListOf } from './ListSheet'
import { JobForm } from './JobForm'
import { Catering } from './screens/Catering'
import { Home } from './screens/Home'
import { JobPage } from './screens/JobPage'
import { Reports } from './screens/Reports'
import { Stores } from './screens/Stores'
import { Truck } from './screens/Truck'
import type { CollectionName, Collections, Entry, Job } from './types'
import { Aurora, color, Glass, Logo, T } from './ui'

const TABS = ['Home', 'Catering', 'Truck', 'Stores', 'Reports'] as const
type Tab = (typeof TABS)[number]
type SheetState = { kind: 'entry'; draft: EntryDraft } | { kind: 'job'; job?: Job; date?: string } | { kind: 'account' }

export interface Ctx {
  rows: Rows
  today: string
  admin: boolean
  save: <K extends CollectionName>(name: K, row: Collections[K]) => void
  /** Deletes, with a way back. */
  drop: <K extends CollectionName>(name: K, row: Collections[K]) => void
  openEntry: (draft: EntryDraft) => void
  /** Shows the sales and expenses behind a number. */
  openList: (list: ListOf) => void
  openJob: (job?: Job, date?: string) => void
  /** Goes to the bank check. */
  openBank: () => void
  goJob: (id: string) => void
}

/** Today's date, kept right when the app stays open past midnight. */
function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const check = () => setToday(toDay(new Date()))
    const timer = setInterval(check, 60_000)
    const watch = AppState.addEventListener('change', check)
    return () => {
      clearInterval(timer)
      watch.remove()
    }
  }, [])
  return today
}

export function App({ backend, changePin }: { backend: Backend; changePin: () => void }) {
  const today = useToday()
  const [rows, setRows] = useState<Partial<Rows>>({})
  const [broken, setBroken] = useState(false)
  const [tab, setTab] = useState<Tab>('Home')
  const [jobId, setJobId] = useState<string>()
  const [team, setTeam] = useState<TeamList>()
  const [sheet, setSheet] = useState<SheetState>()
  const [bank, setBank] = useState(false)
  const [list, setList] = useState<ListOf>()
  const [toast, setToast] = useState<{ text: string; undo?: () => void }>()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const main = useRef<ScrollViewInstance>(null)
  const safe = useSafeAreaInsets()

  useEffect(() => {
    const stops = (['entries', 'stores', 'jobs'] as const).map((name) =>
      backend.watch(name, (list) => setRows((r) => ({ ...r, [name]: list })), () => setBroken(true)),
    )
    // The app still opens when one of these cannot be read.
    const more: CollectionName[] = backend.role === 'admin' ? ['packages', 'daysOff', 'business', 'checks', 'moves'] : ['packages', 'daysOff', 'business']
    for (const name of more) {
      stops.push(backend.watch(name, (list) => setRows((r) => ({ ...r, [name]: list })), () => setRows((r) => ({ ...r, [name]: [] }))))
    }
    return () => stops.forEach((stop) => stop())
  }, [backend])
  useEffect(() => backend.team?.watch(setTeam, () => setTeam(undefined)), [backend])
  useEffect(() => { main.current?.scrollTo({ y: 0, animated: false }) }, [tab, jobId])

  const say = useCallback((text: string, undo?: () => void, after?: () => void) => {
    clearTimeout(timer.current)
    setToast({ text, undo })
    // A new message must not cancel the clean-up that belongs to an earlier one.
    if (after) setTimeout(after, 8000)
    timer.current = setTimeout(() => setToast(undefined), undo ? 7500 : 3500)
  }, [])

  // Saving is not awaited: with no signal, Firebase keeps the change and sends it later.
  const save: Ctx['save'] = (name, row) => {
    backend.put(name, 'tax' in row ? { ...row, tax: undefined } : row).catch(() => say('That change was not saved. You may not have permission.'))
  }

  const taxed = useMemo(() => withTax(rows.entries ?? [], rows.jobs ?? []), [rows.entries, rows.jobs])

  if (broken) return <Glass><T role="alert">Your numbers could not be loaded. Close the app and open it again.</T></Glass>
  if (!rows.entries || !rows.stores || !rows.jobs) return <Glass><T tone="muted">Loading your numbers…</T></Glass>

  const ready: Rows = { packages: [], daysOff: [], business: [], checks: [], moves: [], entries: taxed, stores: rows.stores, jobs: rows.jobs }
  for (const name of ['packages', 'daysOff', 'business', 'checks', 'moves'] as const) Object.assign(ready, rows[name] && { [name]: rows[name] })
  const ctx: Ctx = {
    rows: ready,
    today,
    admin: backend.role === 'admin',
    save,
    drop: (name, row) => {
      backend.remove(name, row.id).catch(() => say('That was not deleted. Try again.'))
      say('Deleted', () => { save(name, row); say('Put back') })
    },
    openEntry: (draft) => setSheet({ kind: 'entry', draft }),
    openList: setList,
    openJob: (job, date) => setSheet({ kind: 'job', job, date }),
    openBank: () => { setBank(true); setTab('Reports') },
    goJob: (id) => { setTab('Catering'); setJobId(id) },
  }

  const removeEntry = (entry: Entry) => {
    let undone = false
    backend.remove('entries', entry.id).catch(() => say('That was not deleted. Try again.'))
    setSheet(undefined)
    say('Deleted', () => { undone = true; save('entries', entry); say('Put back') }, () => {
      if (!undone && entry.photo) backend.removePhoto(entry.photo).catch(() => {})
    })
  }
  const removeJob = (job: Job) => {
    ctx.drop('jobs', job)
    setSheet(undefined)
    setJobId(undefined)
  }
  const asking = team?.asking.length ?? 0
  const job = ready.jobs.find((j) => j.id === jobId)

  return (
    <Aurora dim>
      <View style={{ backgroundColor: color.card, borderBottomWidth: 1, borderBottomColor: color.border, paddingTop: 8 + safe.top, paddingBottom: 8, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Logo />
        <Pressable accessibilityRole="button" accessibilityLabel={asking ? `Account, ${asking} waiting to join` : 'Account'} onPress={() => setSheet({ kind: 'account' })}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: color.onGold, fontWeight: '800', fontSize: 17 }}>{backend.name.charAt(0).toUpperCase()}</Text>
          {asking > 0 && (
            <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#c62828', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{asking}</Text>
            </View>
          )}
        </Pressable>
      </View>
      <ScrollView ref={main} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16, paddingBottom: 32, gap: 12 }}>
          {backend.sample && (
            <View style={{ backgroundColor: color.dark, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14 }}>
              <T small>These are sample numbers. You can try everything, but nothing is kept.</T>
            </View>
          )}
          {tab === 'Home' && <Home {...ctx} />}
          {tab === 'Catering' && (job ? <JobPage {...ctx} job={job} onBack={() => setJobId(undefined)} /> : <Catering {...ctx} />)}
          {tab === 'Truck' && <Truck {...ctx} />}
          {tab === 'Stores' && <Stores {...ctx} />}
          {tab === 'Reports' && <Reports {...ctx} bank={bank} />}
        </View>
      </ScrollView>
      <View role="navigation" accessibilityLabel="Sections" style={{ backgroundColor: '#132c38', borderTopWidth: 1, borderTopColor: color.border, paddingBottom: safe.bottom }}>
        <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row' }}>
          {TABS.map((t) => (
            <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: t === tab }} aria-current={t === tab ? 'page' : undefined} onPress={() => { setTab(t); setJobId(undefined); setBank(false) }}
              style={{ flex: 1, minHeight: 54, minWidth: 0, alignItems: 'center', justifyContent: 'center', borderTopWidth: 3, borderTopColor: t === tab ? color.gold : 'transparent' }}>
              <T small bold numberOfLines={1} tone={t === tab ? 'gold' : 'muted'}>{t}</T>
            </Pressable>
          ))}
        </View>
      </View>
      {/* It steps aside for the entry form, and is there again after. */}
      {list && !sheet && <ListSheet ctx={ctx} list={list} onClose={() => setList(undefined)} />}
      {sheet?.kind === 'entry' && (
        <EntryForm ctx={ctx} backend={backend} draft={sheet.draft} onClose={() => setSheet(undefined)} onDelete={removeEntry}
          onSave={(entry) => { save('entries', entry); setSheet(undefined); say('Saved') }} />
      )}
      {sheet?.kind === 'account' && <AccountSheet backend={backend} changePin={() => { setSheet(undefined); changePin() }} team={team} say={say} onClose={() => setSheet(undefined)} />}
      {sheet?.kind === 'job' && (
        <JobForm ctx={ctx} job={sheet.job} date={sheet.date} onClose={() => setSheet(undefined)} onDelete={removeJob}
          onSave={(j) => { save('jobs', j); setSheet(undefined); setTab('Catering'); setJobId(j.id); say('Saved') }} />
      )}
      {toast && (
        <View role="status" aria-live="polite" style={{ position: 'absolute', left: 16, right: 16, bottom: 72 + safe.bottom, alignItems: 'center' }}>
          <View style={{ width: '100%', maxWidth: 480, minHeight: 52, borderRadius: 12, backgroundColor: color.text, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T style={{ color: color.onGold, flex: 1 }}>{toast.text}</T>
            {toast.undo && (
              <Pressable accessibilityRole="button" onPress={toast.undo} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
                <T bold style={{ color: color.onGold, textDecorationLine: 'underline' }}>Undo</T>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </Aurora>
  )
}
