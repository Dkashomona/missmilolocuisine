import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState, Platform, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AccountSheet, type TeamList } from './AccountSheet'
import type { Backend, Rows } from './data/backend'
import { toDay } from './dates'
import { getPhoto } from './photo'
import { withTax } from './reports'
import { EntryForm, type EntryDraft } from './EntryForm'
import { ListSheet, type ListOf } from './ListSheet'
import { entriesOf, type Several } from './several'
import { SeveralSheet } from './SeveralSheet'
import { SearchSheet } from './SearchSheet'
import { openNewest, watchVersion } from './platform/new-version'
import { JobForm } from './JobForm'
import { Catering } from './screens/Catering'
import { Home } from './screens/Home'
import { JobPage } from './screens/JobPage'
import { Reports } from './screens/Reports'
import { Stores } from './screens/Stores'
import { Truck } from './screens/Truck'
import type { CollectionName, Collections, Entry, Job } from './types'
import { Btn, color, Drawing, Glass, Hourglass, IconBtn, Logo, Notice, PAGE, Sheet, T, useLaptop, Working, type Icon } from './ui'

const TABS = ['Home', 'Catering', 'Truck', 'Stores', 'Reports'] as const
type Tab = (typeof TABS)[number]
const TAB_ICON: Record<Tab, Icon> = { Home: 'home', Catering: 'dish', Truck: 'truck', Stores: 'store', Reports: 'chart' }
/** What the hourglass says while something is saved. */
const SAVING: Record<Exclude<CollectionName, 'entries'>, string> = {
  stores: 'Saving the store…', jobs: 'Saving the job…', packages: 'Saving the package…', business: 'Saving your details…',
  checks: 'Saving your money count…', moves: 'Saving this money…', reasons: 'Saving your list…', daysOff: 'Saving the day…',
}
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
type SheetState = { kind: 'entry'; draft: EntryDraft; /** The rest of a recording, to go back to. */ rest?: Several } | { kind: 'job'; job?: Job; date?: string } | { kind: 'account' } | { kind: 'photo' } | { kind: 'several'; several: Several }

export interface Ctx {
  rows: Rows
  today: string
  admin: boolean
  /** `quiet` is for a small tick that needs no hourglass. */
  save: <K extends CollectionName>(name: K, row: Collections[K], quiet?: boolean) => void
  /** Deletes, with a way back. */
  drop: <K extends CollectionName>(name: K, row: Collections[K]) => void
  /** The same for a sale or expense, and its receipt photo. */
  dropEntry: (entry: Entry) => void
  /** The same for a job, with its payments, expenses and photos. */
  dropJob: (job: Job) => void
  openEntry: (draft: EntryDraft) => void
  /** The fast buttons on Home: a receipt picture or a recording first, the form after. */
  fast: { voice: boolean; scan: () => void; heard: (recording: string) => void; problem: (text: string) => void }
  /** Shows the sales and expenses behind a number. */
  openList: (list: ListOf) => void
  openJob: (job?: Job, date?: string) => void
  /** Goes to the bank check. */
  /** Opens the bank check. `count` also starts the first money count, when there is none. */
  openBank: (count?: boolean) => void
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

export function App({ backend, changePin }: { backend: Backend; /** Left out when there is no PIN, with sample numbers. */ changePin?: () => void }) {
  const today = useToday()
  const laptop = useLaptop()
  const [rows, setRows] = useState<Partial<Rows>>({})
  const [broken, setBroken] = useState(false)
  const [tab, setTab] = useState<Tab>('Home')
  const [jobId, setJobId] = useState<string>()
  const [team, setTeam] = useState<TeamList>()
  const [sheet, setSheet] = useState<SheetState>()
  const [bank, setBank] = useState<'see' | 'count'>()
  const [list, setList] = useState<ListOf>()
  const [search, setSearch] = useState<string>()
  const [voice, setVoice] = useState(false)
  const [newer, setNewer] = useState(false)
  const [toast, setToast] = useState<{ text: string; undo?: () => void; busy?: boolean }>()
  const turn = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const main = useRef<ScrollViewInstance>(null)
  const safe = useSafeAreaInsets()

  useEffect(() => {
    const stops = (['entries', 'stores', 'jobs'] as const).map((name) =>
      backend.watch(name, (list) => setRows((r) => ({ ...r, [name]: list })), () => setBroken(true)),
    )
    // The app still opens when one of these cannot be read.
    const more: CollectionName[] = backend.role === 'admin' ? ['packages', 'daysOff', 'business', 'checks', 'moves', 'reasons'] : ['packages', 'daysOff', 'business']
    for (const name of more) {
      stops.push(backend.watch(name, (list) => setRows((r) => ({ ...r, [name]: list })), () => setRows((r) => ({ ...r, [name]: [] }))))
    }
    return () => stops.forEach((stop) => stop())
  }, [backend])
  useEffect(() => { backend.reader.ready().then(setVoice) }, [backend])
  useEffect(() => backend.team?.watch(setTeam, () => setTeam(undefined)), [backend])
  useEffect(() => { main.current?.scrollTo({ y: 0, animated: false }) }, [tab, jobId])

  useEffect(() => watchVersion(() => setNewer(true)), [])

  const say = useCallback((text: string, undo?: () => void) => {
    turn.current++
    clearTimeout(timer.current)
    setToast({ text, undo })
    timer.current = setTimeout(() => setToast(undefined), undo ? 7500 : 3500)
  }, [])

  /** Shows the hourglass until the work is done. With no signal it lets go, because Firebase keeps the change and sends it later. */
  const work = (doing: string, job: Promise<void>, done: string, failed: string, undo?: () => void) => {
    clearTimeout(timer.current)
    const mine = ++turn.current
    setToast({ text: doing, busy: true })
    const end = (text: string) => { if (mine === turn.current) say(text, undo) }
    // The words stay long enough to be read.
    const finished = Promise.all([job, wait(600)]).then(() => end(done))
    finished.catch(() => say(failed))
    wait(4000).then(() => end(`${done} on this device. It goes online when the signal is back.`))
  }
  const save: Ctx['save'] = (name, row, quiet) => {
    const job = backend.put(name, 'tax' in row ? { ...row, tax: undefined } : row)
    const failed = 'That change was not saved. You may not have permission.'
    if (quiet) job.catch(() => say(failed))
    else work('kind' in row ? `Saving your ${row.kind === 'expense' ? 'expense' : row.side === 'catering' ? 'payment' : 'sale'}…` : SAVING[name as keyof typeof SAVING], job, 'Saved', failed)
  }

  const taxed = useMemo(() => withTax(rows.entries ?? [], rows.jobs ?? []), [rows.entries, rows.jobs])

  if (broken) return <Glass><T role="alert">Your numbers could not be loaded. Close the app and open it again.</T></Glass>
  if (!rows.entries || !rows.stores || !rows.jobs) return <Glass><Working>Loading your numbers…</Working></Glass>

  const ready: Rows = { packages: [], daysOff: [], business: [], checks: [], moves: [], reasons: [], entries: taxed, stores: rows.stores, jobs: rows.jobs }
  for (const name of ['packages', 'daysOff', 'business', 'checks', 'moves', 'reasons'] as const) Object.assign(ready, rows[name] && { [name]: rows[name] })
  const scan = (from: 'camera' | 'library') => getPhoto(from).then(
    (picture) => { if (picture) setSheet({ kind: 'entry', draft: { kind: 'expense', picture } }) },
    (e) => say((e as Error).message === 'camera' ? 'The camera is not allowed. Turn it on for this app in the phone settings, or upload a photo.' : 'This picture could not be read. Try another one, or take it again.'),
  )
  const putBack: Ctx['save'] = (name, row) =>
    work('Putting it back…', backend.put(name, 'tax' in row ? { ...row, tax: undefined } : row), 'Put back', 'That could not be put back. Try again.')
  const ctx: Ctx = {
    rows: ready,
    today,
    admin: backend.role === 'admin',
    save,
    drop: (name, row) => work('Deleting…', backend.remove(name, row.id), 'Deleted', 'That was not deleted. Try again.', () => putBack(name, row)),
    dropEntry: (entry) => {
      let undone = false
      work('Deleting…', backend.remove('entries', entry.id), 'Deleted', 'That was not deleted. Try again.', () => { undone = true; putBack('entries', entry) })
      // The photo waits until the way back has closed.
      if (entry.photo) wait(14_000).then(() => { if (!undone) backend.removePhoto(entry.photo!).catch(() => {}) })
    },
    dropJob: (job) => {
      const money = taxed.filter((e) => e.jobId === job.id)
      let undone = false
      work('Deleting…', backend.removeJob(job, money), 'Deleted', 'That was not deleted. Try again.', () => {
        undone = true
        work('Putting it back…', backend.putJob(job, money.map((e) => ({ ...e, tax: undefined }))), 'Put back', 'That could not be put back. Try again.')
      })
      wait(14_000).then(() => { if (!undone) for (const e of money) if (e.photo) backend.removePhoto(e.photo).catch(() => {}) })
    },
    openEntry: (draft) => setSheet({ kind: 'entry', draft }),
    fast: {
      voice,
      // A browser opens its own window for this: the files of a computer, or the camera and gallery of a phone.
      scan: () => (Platform.OS === 'web' ? scan('library') : setSheet({ kind: 'photo' })),
      heard: (recording) => setSheet({ kind: 'entry', draft: { kind: 'expense', recording } }),
      problem: say,
    },
    openList: setList,
    openJob: (job, date) => setSheet({ kind: 'job', job, date }),
    openBank: (count) => { setBank(count ? 'count' : 'see'); setTab('Reports') },
    goJob: (id) => { setTab('Catering'); setJobId(id) },
  }

  const saveSeveral = (several: Several) => {
    const { entries, stores } = entriesOf(several, ready.stores, ctx.admin, today)
    work(`Saving all ${entries.length}…`, backend.putSeveral(entries, stores), `Saved ${entries.length}`, 'That was not saved. Try again.',
      () => work('Taking it back…', backend.removeSeveral(entries), 'Taken back', 'That could not be taken back. Try again.'))
  }
  const removeJob = (job: Job) => {
    ctx.dropJob(job)
    setSheet(undefined)
    setJobId(undefined)
  }
  const asking = team?.asking.length ?? 0
  const job = ready.jobs.find((j) => j.id === jobId)
  const covered = !!sheet || !!list || search !== undefined
  const notice = toast && (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'box-none', alignItems: 'center', justifyContent: toast.busy ? 'center' : 'flex-end', paddingHorizontal: 16, paddingBottom: 72 + safe.bottom }}>
      {toast.busy ? (
        <View role="status" aria-live="polite" style={{ alignItems: 'center', gap: 14, paddingVertical: 22, paddingHorizontal: 28, borderRadius: 18, borderWidth: 1, borderColor: color.edge, backgroundColor: color.sheet, boxShadow: `0 18px 50px ${color.shade}`, pointerEvents: 'none' }}>
          <Hourglass size={52} />
          <T bold center>{toast.text}</T>
        </View>
      ) : (
        <View role="status" aria-live="polite" style={{ width: '100%', maxWidth: 480, minHeight: 52, borderRadius: 12, backgroundColor: color.text, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T style={{ color: color.onMain, flex: 1, paddingVertical: 8 }}>{toast.text}</T>
          {toast.undo && (
            <Pressable accessibilityRole="button" onPress={toast.undo} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
              <T bold style={{ color: color.onMain, textDecorationLine: 'underline' }}>Undo</T>
            </Pressable>
          )}
        </View>
      )}
    </View>
  )

  /** At the bottom on a phone, in the bar at the top on a laptop. */
  const tabs = (
    <View role="navigation" accessibilityLabel="Sections" style={laptop ? { flexDirection: 'row', gap: 4 } : { backgroundColor: color.bar, borderTopWidth: 1, borderTopColor: color.line, paddingBottom: safe.bottom }}>
      <View style={{ width: laptop ? undefined : '100%', maxWidth: 720, alignSelf: 'center', flexDirection: 'row', gap: laptop ? 4 : 0 }}>
        {TABS.map((t) => (
          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: t === tab }} aria-current={t === tab ? 'page' : undefined} onPress={() => { setTab(t); setJobId(undefined); setBank(undefined) }}
            style={laptop
              ? { minHeight: 44, flexDirection: 'row', gap: 8, paddingHorizontal: 14, borderRadius: 12, alignItems: 'center', backgroundColor: t === tab ? color.mainSoft : undefined }
              : { flex: 1, minHeight: 60, minWidth: 0, gap: 3, alignItems: 'center', justifyContent: 'center' }}>
            <Drawing icon={TAB_ICON[t]} ink={t === tab ? color.main : color.muted} size={laptop ? 19 : 22} />
            <T small bold numberOfLines={1} tone={t === tab ? 'main' : 'muted'} style={!laptop && { fontSize: 12, lineHeight: 16 }}>{t}</T>
          </Pressable>
        ))}
      </View>
    </View>
  )

  return (
    <Notice.Provider value={notice}>
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ backgroundColor: color.bar, borderBottomWidth: 1, borderBottomColor: color.line, paddingTop: 8 + safe.top, paddingBottom: 8, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Logo />
        {laptop && tabs}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconBtn icon="search" label="Search" onPress={() => setSearch('')} />
        <Pressable accessibilityRole="button" accessibilityLabel={asking ? `Account, ${asking} waiting to join` : 'Account'} onPress={() => setSheet({ kind: 'account' })}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color.main, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: color.onMain, fontWeight: '800', fontSize: 17 }}>{backend.name.charAt(0).toUpperCase()}</Text>
          {asking > 0 && (
            <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: color.badge, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: color.white, fontWeight: '700', fontSize: 12 }}>{asking}</Text>
            </View>
          )}
        </Pressable>
        </View>
      </View>
      {newer && (
        <Pressable accessibilityRole="button" onPress={openNewest} style={{ minHeight: 44, backgroundColor: color.main, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
          <T bold center style={{ color: color.onMain }}>A new version is ready. Tap here to open it.</T>
        </Pressable>
      )}
      <ScrollView ref={main} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <View style={{ width: '100%', maxWidth: laptop ? PAGE : 720, alignSelf: 'center', padding: 16, paddingBottom: 32, gap: 12 }}>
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
      {!laptop && tabs}
      {/* It steps aside for the entry form, and is there again after. */}
      {search !== undefined && !sheet && !list && <SearchSheet ctx={ctx} text={search} onText={setSearch} onClose={() => setSearch(undefined)} />}
      {list && !sheet && <ListSheet ctx={ctx} list={list} onClose={() => setList(undefined)} />}
      {sheet?.kind === 'entry' && (
        <EntryForm ctx={ctx} backend={backend} draft={sheet.draft} onClose={() => setSheet(sheet.rest && { kind: 'several', several: sheet.rest })} onDelete={(entry) => { ctx.dropEntry(entry); setSheet(undefined) }}
          onSeveral={(several) => setSheet({ kind: 'several', several })}
          onSave={(entry) => {
            save('entries', entry)
            const { rest } = sheet
            const left = rest?.fills.filter((f) => !('fill' in sheet.draft) || f !== sheet.draft.fill)
            setSheet(rest && left?.length ? { kind: 'several', several: { ...rest, fills: left } } : undefined)
          }} />
      )}
      {sheet?.kind === 'several' && (
        <SeveralSheet ctx={ctx} several={sheet.several} onClose={() => setSheet(undefined)} onSave={() => { saveSeveral(sheet.several); setSheet(undefined) }}
          onChange={(fills) => setSheet(fills.length ? { kind: 'several', several: { ...sheet.several, fills } } : undefined)}
          onEdit={(i) => {
            const { fills, side, jobId } = sheet.several
            setSheet({ kind: 'entry', draft: { kind: fills[i].kind, side, jobId, fill: fills[i] }, rest: sheet.several })
          }} />
      )}
      {sheet?.kind === 'photo' && (
        <Sheet title="Add a receipt" onClose={() => setSheet(undefined)}>
          <Btn main onPress={() => scan('camera')}>Take a photo</Btn>
          <Btn onPress={() => scan('library')}>Upload a photo</Btn>
        </Sheet>
      )}
      {sheet?.kind === 'account' && <AccountSheet backend={backend} changePin={changePin && (() => { setSheet(undefined); changePin() })} team={team} say={say} onClose={() => setSheet(undefined)} />}
      {sheet?.kind === 'job' && (
        <JobForm ctx={ctx} job={sheet.job} date={sheet.date} onClose={() => setSheet(undefined)} onDelete={removeJob}
          onSave={(j) => { save('jobs', j); setSheet(undefined); setTab('Catering'); setJobId(j.id) }} />
      )}
      {!covered && notice}
    </View>
    </Notice.Provider>
  )
}
