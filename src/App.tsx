import { useCallback, useEffect, useRef, useState } from 'react'
import { AccountSheet, type TeamList } from './AccountSheet'
import type { Backend, Rows } from './data/backend'
import { toDay } from './dates'
import { EntryForm, type EntryDraft } from './EntryForm'
import { JobForm } from './JobForm'
import { Catering } from './screens/Catering'
import { Home } from './screens/Home'
import { JobPage } from './screens/JobPage'
import { Stores } from './screens/Stores'
import { Truck } from './screens/Truck'
import type { CollectionName, Collections, Entry, Job } from './types'
import { Glass, Logo } from './ui'

const TABS = ['Home', 'Catering', 'Truck', 'Stores'] as const
type Tab = (typeof TABS)[number]
type SheetState = { kind: 'entry'; draft: EntryDraft } | { kind: 'job'; job?: Job } | { kind: 'account' }

export interface Ctx {
  rows: Rows
  today: string
  admin: boolean
  save: <K extends CollectionName>(name: K, row: Collections[K]) => void
  openEntry: (draft: EntryDraft) => void
  openJob: (job?: Job) => void
  goJob: (id: string) => void
}

/** Today's date, kept right when the app stays open past midnight. */
function useToday() {
  const [today, setToday] = useState(() => toDay(new Date()))
  useEffect(() => {
    const check = () => setToday(toDay(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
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
  const [toast, setToast] = useState<{ text: string; undo?: () => void }>()
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    const stops = (['entries', 'stores', 'jobs'] as const).map((name) =>
      backend.watch(name, (list) => setRows((r) => ({ ...r, [name]: list })), () => setBroken(true)),
    )
    return () => stops.forEach((stop) => stop())
  }, [backend])
  useEffect(() => backend.team?.watch(setTeam, () => setTeam(undefined)), [backend])
  useEffect(() => { main.current?.scrollTo(0, 0) }, [tab, jobId])

  const say = useCallback((text: string, undo?: () => void, after?: () => void) => {
    clearTimeout(timer.current)
    setToast({ text, undo })
    // A new message must not cancel the clean-up that belongs to an earlier one.
    if (after) setTimeout(after, 8000)
    timer.current = setTimeout(() => setToast(undefined), undo ? 7500 : 3500)
  }, [])

  // Saving is not awaited: with no signal, Firebase keeps the change and sends it later.
  const save: Ctx['save'] = (name, row) => {
    backend.put(name, row).catch(() => say('That change was not saved. You may not have permission.'))
  }

  if (broken) return <Glass><p role="alert">Your numbers could not be loaded. Close the app and open it again.</p></Glass>
  if (!rows.entries || !rows.stores || !rows.jobs) return <Glass><p className="muted">Loading your numbers…</p></Glass>

  const ready = rows as Rows
  const ctx: Ctx = {
    rows: ready,
    today,
    admin: backend.role === 'admin',
    save,
    openEntry: (draft) => setSheet({ kind: 'entry', draft }),
    openJob: (job) => setSheet({ kind: 'job', job }),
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
    backend.remove('jobs', job.id).catch(() => say('That was not deleted. Try again.'))
    setSheet(undefined)
    setJobId(undefined)
    say('Deleted', () => { save('jobs', job); say('Put back') })
  }
  const asking = team?.asking.length ?? 0
  const job = ready.jobs.find((j) => j.id === jobId)

  return (
    <div className="shell">
      <header className="top">
        <Logo />
        <button className="avatar" aria-label={asking ? `Account, ${asking} waiting to join` : 'Account'} onClick={() => setSheet({ kind: 'account' })}>
          {backend.name.charAt(0).toUpperCase()}
          {asking > 0 && <i>{asking}</i>}
        </button>
      </header>
      <main className="main" ref={main}>
        <div className="page">
          {backend.sample && <p className="note">These are sample numbers. You can try everything, but nothing is kept.</p>}
          {tab === 'Home' && <Home {...ctx} />}
          {tab === 'Catering' && (job ? <JobPage {...ctx} job={job} onBack={() => setJobId(undefined)} /> : <Catering {...ctx} />)}
          {tab === 'Truck' && <Truck {...ctx} />}
          {tab === 'Stores' && <Stores {...ctx} />}
        </div>
      </main>
      <nav className="tabs" aria-label="Sections">
        <div>
          {TABS.map((t) => (
            <button key={t} aria-current={t === tab ? 'page' : undefined} onClick={() => { setTab(t); setJobId(undefined) }}>{t}</button>
          ))}
        </div>
      </nav>
      {sheet?.kind === 'entry' && (
        <EntryForm ctx={ctx} backend={backend} draft={sheet.draft} onClose={() => setSheet(undefined)} onDelete={removeEntry}
          onSave={(entry) => { save('entries', entry); setSheet(undefined); say('Saved') }} />
      )}
      {sheet?.kind === 'account' && <AccountSheet backend={backend} changePin={changePin} team={team} say={say} onClose={() => setSheet(undefined)} />}
      {sheet?.kind === 'job' && (
        <JobForm ctx={ctx} job={sheet.job} onClose={() => setSheet(undefined)} onDelete={removeJob}
          onSave={(j) => { save('jobs', j); setSheet(undefined); setTab('Catering'); setJobId(j.id); say('Saved') }} />
      )}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && <button onClick={toast.undo}>Undo</button>}
        </div>
      )}
    </div>
  )
}
