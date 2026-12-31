import { useEffect, useRef, useState } from 'react'
import { Image, Platform, Pressable, useWindowDimensions, View } from 'react-native'
import type { Ctx } from './App'
import { useReaderQuestion } from './consent'
import { newId, type Backend } from './data/backend'
import { DateInput } from './DateInput'
import { fromDay, niceDay } from './dates'
import { bought, itemReport } from './items'
import { fromLines, LinesField, toLines } from './LinesField'
import { dollars, moneyInput, parseMoney } from './money'
import { getPhoto } from './photo'
import { asText } from './platform/file-text'
import { canRead, readText } from './platform/read-receipt'
import { parseReceipt } from './receipt'
import { jobMoney, withTax } from './reports'
import { CATEGORIES, EXPENSE_METHODS, SALE_METHODS, type Entry, type Kind, type Method, type Side } from './types'
import { saidKind, sameName, toFills, type Fill } from './smart'
import type { Several } from './several'
import { VoiceButton } from './VoiceButton'
import { Actions, Btn, Chips, color, Facts, Field, Flat, Labeled, s, Segments, Select, Sheet, T, Two, Working } from './ui'
import { same, spelled, WordField, wordList } from './WordField'

/** `picture` and `recording` come from the fast buttons on Home, and are read as soon as the form opens. */
export type EntryDraft = Entry | { kind: Kind; side?: Side; jobId?: string; picture?: string; recording?: string; fill?: Fill }

const KINDS = ['Expense', 'Sale'] as const
const EITHER: readonly Method[] = [...new Set([...EXPENSE_METHODS, ...SALE_METHODS])]

const TRUCK = 'truck'
const NEW_STORE = 'new'
/** Catering money that belongs to no single job, like trays bought for all of them. */
const GENERAL = ''
/** A catering customer never pays through DoorDash. */
const JOB_METHODS: readonly Method[] = ['Cash', 'Cash App', 'Venmo', 'Square']

export function EntryForm({ ctx, backend, draft, onClose, onSave, onDelete, onSeveral }: {
  ctx: Ctx; backend: Backend; draft: EntryDraft
  onClose: () => void; onSave: (e: Entry) => void; onDelete: (e: Entry) => void
  /** The recording told about more than one sale or purchase. */
  onSeveral: (several: Several) => void
}) {
  const old = 'id' in draft ? draft : undefined
  const fast: { picture?: string; recording?: string; fill?: Fill } = 'id' in draft ? {} : draft
  const [kind, setKind] = useState(draft.kind)
  const { rows } = ctx
  const others = rows.entries.filter((e) => e.id !== old?.id)
  /** What a customer still has to pay, without counting this payment. */
  const owedFor = (id: string) => {
    const it = kind === 'sale' && rows.jobs.find((j) => j.id === id)
    return it ? jobMoney(it, others).owed : 0
  }
  const [target, setTarget] = useState(draft.side === 'catering' ? draft.jobId ?? GENERAL : TRUCK)
  const [amount, setAmount] = useState(moneyInput(old ? old.amount : owedFor(target)))
  const [picked, setPicked] = useState<Method | undefined>(old?.method)
  const [date, setDate] = useState(old?.date ?? ctx.today)
  const [storeId, setStoreId] = useState(old?.storeId ?? '')
  const [storeName, setStoreName] = useState('')
  const [category, setCategory] = useState(old?.category === 'Other' ? '' : old?.category ?? '')
  const [note, setNote] = useState(old?.note ?? '')
  const [photo, setPhoto] = useState(old?.photo)
  const [picture, setPicture] = useState(fast.picture)
  const [photoUrl, setPhotoUrl] = useState('')
  const [large, setLarge] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'' | 'reading' | 'listening' | 'saving'>(fast.recording ? 'listening' : fast.picture ? 'reading' : '')
  const [items, setItems] = useState(toLines(old?.items))
  const [itemsOpen, setItemsOpen] = useState(false)
  /** Set while the app asks if what it read or heard is right. */
  const [ask, setAsk] = useState<{ heard?: string; tax?: number; unsure?: string[] }>()
  const [smart, setSmart] = useState(false)
  const [read, setRead] = useState('')
  const reading = useRef(0)
  const { allowed, question } = useReaderQuestion()
  const wide = useWindowDimensions().width >= 480

  useEffect(() => {
    let gone = false
    backend.reader.ready().then((yes) => { if (!gone) setSmart(yes) })
    return () => { gone = true }
  }, [backend])
  useEffect(() => {
    if (!photo) return
    let gone = false
    backend.photoUrl(photo)
      .then((u) => { if (!gone) setPhotoUrl(u) })
      .catch(() => { if (!gone) setError('The receipt photo could not be opened. Check the connection.') })
    return () => { gone = true }
  }, [backend, photo])

  const all: readonly Method[] = kind === 'expense' ? EXPENSE_METHODS : target === TRUCK ? SALE_METHODS : JOB_METHODS
  const methods = old && !all.includes(old.method) ? [old.method, ...all] : all
  const method = picked && methods.includes(picked) ? picked : methods[0]
  const stores = rows.stores.filter((x) => x.active || x.id === old?.storeId).sort((a, b) => a.name.localeCompare(b.name))
  const business = rows.business.find((b) => b.id === 'main')
  const hidden = business?.hiddenWhat ?? []
  const used = rows.entries.filter((e) => e.kind === 'expense').sort((a, b) => b.createdAt - a.createdAt).map((e) => e.category ?? '')
  const whats = wordList(used, CATEGORIES, hidden)
  const jobs = rows.jobs.filter((j) => j.status !== 'Cancelled' || j.id === target).sort((a, b) => b.date.localeCompare(a.date))
  const job = rows.jobs.find((j) => j.id === target)

  // The numbers of the job as they will be, so they follow every key.
  const cents = parseMoney(amount) ?? 0
  const owed = job ? owedFor(job.id) : 0
  const now = job && jobMoney(job, withTax([
    ...others, ...(cents ? [{ id: 'now', kind, side: 'catering' as const, jobId: job.id, date, method, amount: cents, createdAt: 0 }] : []),
  ], rows.jobs))

  const pickTarget = (id: string) => {
    // An amount that the app filled in follows the job. A typed one stays.
    if (!old && kind === 'sale' && (!amount || amount === moneyInput(owedFor(target)))) setAmount(moneyInput(owedFor(id)))
    setTarget(id)
  }

  const fillIn = (f: Fill, from: 'photo' | 'voice', as = kind) => {
    setKind(as)
    if (f.target) setTarget(f.target === 'truck' ? TRUCK : f.target)
    if (f.amount) setAmount(moneyInput(f.amount))
    if (f.date) setDate(f.date)
    if (f.method) setPicked(f.method)
    let more = f.note
    if (as === 'expense') {
      if (f.storeId) setStoreId(f.storeId)
      else if (f.storeName && ctx.admin) { setStoreId(NEW_STORE); setStoreName(f.storeName) }
      // Only the admin adds stores, so the name is kept in the note.
      else if (f.storeName) more = [f.storeName, f.note].filter(Boolean).join('. ')
      if (f.what) setCategory(spelled(f.what, [...whats, ...used]))
      if (f.items.length) setItems(toLines(f.items))
    }
    if (more) setNote(more)
    // With no day said, today is meant. A receipt always has its day.
    setAsk({ heard: f.heard, tax: f.tax, unsure: [...(from === 'photo' && !f.date ? ['the day'] : []), ...(f.method ? [] : ['how it was paid'])] })
  }
  /** Sends the picture or the recording to the online reader and fills in the form with the answer. */
  const readOnline = async (from: 'photo' | 'voice', uri: string) => {
    const known = fast.recording ? EITHER : kind === 'sale' ? SALE_METHODS : EXPENSE_METHODS
    const answer = await backend.reader.read({
      from, ...await asText(uri), kind: fast.recording ? 'either' : kind, today: ctx.today, methods: known,
      stores: kind === 'expense' ? stores.map((x) => x.name) : [], words: kind === 'expense' ? whats : [], jobs: jobs.map((j) => j.client),
      items: itemReport(bought(rows.entries, business?.itemNames)).slice(0, 150).map((i) => i.name),
    })
    return toFills(answer, { today: ctx.today, stores, jobs, methods: known })
  }
  const listen = async (uri: string) => {
    const mine = ++reading.current
    setBusy('listening')
    try {
      const fills = await readOnline('voice', uri)
      if (mine !== reading.current || closed.current) return
      const [f] = fills
      const good = fills.filter((x) => x.amount)
      // What is already in the form, like a photo, belongs to one purchase only.
      if (fills.length > 1 && good.length && !old && !picture && !photo) {
        return onSeveral({ missed: fills.filter((x) => !x.amount).map((x) => x.storeName ?? stores.find((y) => y.id === x.storeId)?.name ?? 'one of them'), fills: good.map((x) => ({ ...x, kind: fast.recording ? x.kind ?? saidKind(f.heard) : kind })), heard: f.heard, side: target === TRUCK ? 'truck' : 'catering', jobId: target === TRUCK || target === GENERAL ? undefined : target })
      }
      if (f.heard || f.amount) fillIn(f, 'voice', fast.recording ? f.kind ?? saidKind(f.heard) : kind)
      else setError('I heard nothing. Hold the button and speak close to the microphone.')
    } catch (e) {
      const full = (e as { code?: string }).code === 'functions/resource-exhausted'
      if (mine === reading.current) setError(full ? 'The voice reader reached its limit for this month. Please type it.' : 'I could not hear that. Check the connection and try again, or type it.')
    } finally {
      if (mine === reading.current) setBusy('')
    }
  }
  const scan = async (picked: string) => {
    const mine = ++reading.current
    setBusy('reading')
    setRead('')
    let why = 'I could not read this receipt.'
    if (await backend.reader.ready() && await allowed()) {
      try {
        const [f] = await readOnline('photo', picked)
        if (mine !== reading.current) return
        if (f.amount) {
          fillIn(f, 'photo')
          setBusy('')
          return
        }
      } catch (e) {
        // The reader on this device tries next.
        if (mine !== reading.current) return
        const { code, message } = e as { code?: string; message?: string }
        console.warn('reader', code, message)
        why = code === 'functions/resource-exhausted' ? 'The online reader reached its limit for this month.' : 'The online reader did not answer.'
      }
    }
    if (!canRead()) {
      setRead(`${why} Type the amount. The photo is attached.`)
      setBusy('')
      return
    }
    try {
      const found = parseReceipt(await readText(picked), stores, ctx.today)
      if (mine !== reading.current) return
      const { amount: total, date: day, storeId: known, storeName: name } = found
      if (total) setAmount(moneyInput(total))
      if (day) setDate(day)
      if (known) setStoreId(known)
      else if (name && ctx.admin && !storeId) { setStoreId(NEW_STORE); setStoreName(name) }
      const place = known ? stores.find((x) => x.id === known)?.name : undefined
      const facts = [total && dollars(total), place && `at ${place}`, day && `on ${niceDay(day, ctx.today)}`].filter(Boolean).join(' ')
      if (total) setAsk({ unsure: [...(day ? [] : ['the day']), 'how it was paid'] })
      else setRead(`I could not read the total${facts ? `, only ${facts}` : ''}. Type the amount. The photo is attached.`)
    } catch {
      if (mine === reading.current) setRead('I could not read this receipt. Type the amount. The photo is attached.')
    } finally {
      if (mine === reading.current) setBusy('')
    }
  }
  // A form that was closed while it was still listening stays closed.
  const closed = useRef(false)
  useEffect(() => { closed.current = false; return () => { closed.current = true } }, [])
  const first = useRef(() => { if (fast.fill) { fillIn(fast.fill, 'voice'); setAsk(undefined) } else if (fast.recording) listen(fast.recording); else if (fast.picture) scan(fast.picture) })
  useEffect(() => first.current(), [])
  const addPhoto = async (from: 'camera' | 'library') => {
    setError('')
    setRead('')
    try {
      const got = await getPhoto(from)
      if (!got) return
      setPicture(got)
      if (smart || canRead()) await scan(got)
    } catch (e) {
      setError((e as Error).message === 'camera'
        ? 'The camera is not allowed. Turn it on for this app in the phone settings, or choose a photo.'
        : 'This picture could not be read. Try taking it again.')
    }
  }
  const removePhoto = () => {
    reading.current++
    setBusy('')
    setRead('')
    setLarge(false)
    setAsk(undefined)
    setItems(toLines())
    if (picture) setPicture(undefined)
    else setPhoto(undefined)
  }

  const submit = async () => {
    // A problem is shown on the form, where it can be corrected.
    setAsk(undefined)
    if (!cents) return setError('Type the amount, like 45.50')
    if (!date) return setError('Pick the day.')
    if (kind === 'sale' && !old && target === GENERAL) return setError('Pick the job this payment is for.')
    const newName = storeName.trim()
    if (kind === 'expense' && storeId === NEW_STORE && !newName) return setError('Type the store name.')
    const lines = fromLines(items)
    if (!lines) return setError('Check the item: it needs a name, and a price like 4.50')

    const what = category.trim() ? spelled(category, [...whats, ...used]) : 'Other'
    // Typing a removed word puts it back on the list.
    if (ctx.admin && hidden.some((h) => same(h, what))) ctx.save('business', { ...business, id: 'main', hiddenWhat: hidden.filter((h) => !same(h, what)) }, true)
    const id = old?.id ?? newId()
    let path = photo
    if (picture) {
      setBusy('saving')
      setError('')
      try {
        path = await backend.savePhoto(newId(), picture)
      } catch {
        setBusy('')
        return setError('The photo did not upload. Check the connection and save again, or remove the photo.')
      }
    }
    let store: string | undefined = storeId || undefined
    if (store === NEW_STORE) {
      const same = rows.stores.find((x) => sameName(x.name, newName))
      store = same?.id ?? newId()
      if (!same) ctx.save('stores', { id: store, name: newName, active: true })
    }
    if (old?.photo && old.photo !== path) backend.removePhoto(old.photo).catch(() => {})
    onSave({
      id, kind, date, method, amount: cents,
      side: target === TRUCK ? 'truck' : 'catering',
      jobId: target === TRUCK || target === GENERAL ? undefined : target,
      storeId: kind === 'expense' ? store : undefined,
      category: kind === 'expense' ? what : undefined,
      items: kind === 'expense' && lines.length ? lines : undefined,
      note: note.trim() || undefined,
      photo: path,
      createdAt: old?.createdAt ?? Date.now(),
    })
  }

  /** What this month already went to the same "What for", and with this expense. */
  const goes = () => {
    if (kind !== 'expense' || !category.trim() || !date) return null
    const what = spelled(category, [...whats, ...used])
    const month = fromDay(date).toLocaleDateString('en-US', { month: 'long' })
    const before = others.filter((e) => e.kind === 'expense' && same(e.category ?? 'Other', what) && e.date.slice(0, 7) === date.slice(0, 7)).reduce((n, e) => n + e.amount, 0)
    const fresh = ![...whats, ...used].some((w) => same(w, what))
    return (
      <View style={[s.box, { borderColor: color.border }]}>
        <View style={s.between}>
          <T bold style={{ flex: 1 }}>{what} in {month}</T>
          <T num tone="main" style={{ fontSize: 20, lineHeight: 26 }}>{dollars(before + cents)}</T>
        </View>
        <T small tone="muted">{fresh ? 'New. It goes on your list when you save.' : before ? `${dollars(before)} before${cents ? `, ${dollars(cents)} now` : ''}` : `The first one in ${month}`}</T>
      </View>
    )
  }

  const shown = picture ?? (photo ? photoUrl : '')
  const day = <Labeled label="Day"><DateInput id="day" label="Day" value={date} onChange={setDate} /></Labeled>
  const who = (
    <Select id="target" label="For" value={target} onPick={pickTarget}
      options={[{ value: TRUCK, name: 'Food truck' }, { value: GENERAL, name: kind === 'sale' && !old ? 'Pick the catering job' : 'Catering, no single job' }, ...jobs.map((j) => ({ value: j.id, name: j.client }))]} />
  )
  const title = `${old ? 'Edit' : 'Add'} ${kind === 'expense' ? 'expense' : target === TRUCK ? 'sale' : 'payment'}`
  const photoBox = shown !== '' && (
    <Pressable accessibilityRole="button" accessibilityLabel={large ? 'Make the receipt small' : 'Make the receipt large'} onPress={() => setLarge(!large)}>
      <Image source={{ uri: shown }} accessibilityLabel="Receipt" resizeMode="contain" style={{ width: '100%', height: large ? 460 : 140, borderRadius: 8 }} />
    </Pressable>
  )
  const list = kind === 'expense' && items.list.length > 0 && (
    <View style={s.box}>
      <View style={s.between}><T bold>Items</T><T small tone="muted">{items.list.length}</T></View>
      {items.list.map((l, i) => <View key={i} style={[s.between, i > 0 && s.above]}><T style={{ flex: 1 }}>{l.name}</T><T num>{l.amount ? dollars(l.amount) : 'No price'}</T></View>)}
    </View>
  )
  const either = (fast.recording || fast.fill) && <Segments small label="Sale or expense" options={KINDS} value={kind === 'sale' ? 'Sale' : 'Expense'} onPick={(k) => setKind(k === 'Sale' ? 'sale' : 'expense')} />
  if (!ask && !read && !error && ((fast.recording && busy === 'listening') || (fast.picture && picture === fast.picture && busy === 'reading'))) {
    return (
      <Sheet title="One moment" onClose={onClose}>
        {photoBox}
        <Working>{busy === 'listening' ? 'Writing down what you said…' : 'Reading your receipt…'}</Working>
        {question}
      </Sheet>
    )
  }
  if (ask) {
    const place = storeId === NEW_STORE ? `${storeName} (new)` : stores.find((x) => x.id === storeId)?.name
    const facts: [string, string | undefined][] = [
      ['Amount', cents ? dollars(cents) : 'Not found'],
      ['Tax inside', ask.tax ? dollars(ask.tax) : undefined],
      ['Day', date && niceDay(date, ctx.today)],
      ['Store', kind === 'expense' ? place ?? 'No store' : undefined],
      [kind === 'sale' ? 'Paid by' : 'We paid with', method],
      ['What for', kind === 'expense' ? category || 'Other' : undefined],
      ['For', job?.client ?? (target === TRUCK ? 'Food truck' : kind === 'sale' ? 'No job picked' : 'Catering, no single job')],
      ['Note', note],
    ]
    return (
      <Sheet title="Is this right?" sub={title} onClose={onClose}
        foot={
          <View style={s.line}>
            <Flat icon="edit" onPress={() => setAsk(undefined)}>No, edit</Flat>
            <View style={{ flex: 1 }} />
            <Btn main style={{ minWidth: 130 }} onPress={submit}>Yes, save</Btn>
          </View>
        }>
        {either}
        {ask.heard && <View style={s.box}><T small bold tone="muted">You said</T><T>{ask.heard}</T></View>}
        {photoBox}
        {!!ask.unsure?.length && <T small tone="warn" role="status">I did not find {ask.unsure.join(' or ')}. Please check it.</T>}
        <Facts rows={facts.flatMap(([name, value]) => (value ? [{ name, value }] : []))} />
        {list}
        {goes()}
      </Sheet>
    )
  }
  return (
    <Sheet title={title} sub={job?.client} onClose={onClose}
      foot={busy === 'saving' ? <Working>Saving your receipt photo…</Working> : <Actions error={error} busy={busy !== ''} onCancel={onClose} onSave={submit} onDelete={old && (() => onDelete(old))} />}>
      {either}
      {kind === 'expense' && (
        <View style={s.box}>
          {photoBox}
          {busy === 'reading' ? <Working>Reading your receipt…</Working> : read !== '' && <T small tone="main" role="status">{read}</T>}
          <Two>
            {picture || photo ? <Flat style={s.half} icon="trash" onPress={removePhoto}>Remove photo</Flat> : (
              <>
                {Platform.OS !== 'web' && <Flat style={s.half} icon="scan" onPress={() => addPhoto('camera')}>Take a photo</Flat>}
                <Flat style={s.half} icon="photo" onPress={() => addPhoto('library')}>{Platform.OS === 'web' ? 'Add the receipt photo' : 'Pick a photo'}</Flat>
              </>
            )}
          </Two>
          {!picture && !photo && (smart || canRead()) && <T small tone="muted">The app reads it by itself, then asks you if it is right.</T>}
        </View>
      )}
      {smart && (
        <View style={s.box}>
          {busy === 'listening' ? <Working>Writing down what you said…</Working> : (
            <VoiceButton disabled={busy !== ''} onStart={() => { setError(''); setRead('') }} onDone={listen} onProblem={setError} />
          )}
        </View>
      )}
      <View style={{ gap: 6 }}>
        <Field id="amount" label="Amount" inputMode="decimal" autoComplete="off" autoFocus={!old} selectTextOnFocus={!old} placeholder="$0.00" value={amount} onChangeText={setAmount}
          look={{ fontSize: 32, fontWeight: '700', textAlign: 'center', minHeight: 68 }} />
        {owed > 0 && <T small center tone={cents > owed ? 'warn' : 'muted'}>{cents > owed ? `${dollars(cents - owed)} more than what is left to pay` : `${dollars(owed)} left to pay`}</T>}
      </View>
      <Chips label={kind === 'sale' ? 'Paid by' : 'We paid with'} options={methods} value={method} onPick={setPicked} />
      {wide ? <Two><View style={s.half}>{day}</View><View style={s.half}>{who}</View></Two> : <>{day}{who}</>}
      {kind === 'expense' && target === GENERAL && <T small tone="muted">Pick a job to count this in the gain of that job.</T>}
      {kind === 'expense' && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
            <Select id="store" label="Store" style={s.half} value={storeId} onPick={setStoreId}
              options={[{ value: '', name: 'No store' }, ...stores.map((x) => ({ value: x.id, name: x.name })), ...(storeId === NEW_STORE ? [{ value: NEW_STORE, name: 'New store' }] : [])]} />
            {ctx.admin && storeId !== NEW_STORE && <Flat icon="plus" style={{ marginTop: 26, minHeight: 48 }} onPress={() => setStoreId(NEW_STORE)}>Add store</Flat>}
          </View>
          {storeId === NEW_STORE && <Field id="store-name" label="New store name" autoFocus={!storeName} value={storeName} onChangeText={setStoreName} />}
          <WordField id="what" label="What for" placeholder="Type it, like Uniforms" words={whats} value={category} onChange={setCategory}
            onRemove={ctx.admin ? (w) => ctx.save('business', { ...business, id: 'main', hiddenWhat: [...hidden, w] }, true) : undefined} />
          {goes()}
        </>
      )}
      {kind === 'expense' && (items.list.length || itemsOpen ? (
        <View style={s.box}>
          <LinesField id="item" label="Items" hint="Like Rice, 20 lb" none="No price" value={items} onChange={setItems} />
          <T small tone="muted">With the size in the name, like 20 lb, the item report can compare stores.</T>
        </View>
      ) : <Flat icon="plus" onPress={() => setItemsOpen(true)}>Add the items, for the item report</Flat>)}
      <Field id="note" label="Note" placeholder="Only if you want" value={note} onChangeText={setNote} />
      {now && (
        <View style={s.box}>
          <T small bold tone="muted">After you save</T>
          <Facts rows={[
            { name: 'Received', value: dollars(now.sold) },
            ...(kind === 'expense' ? [{ name: 'Spent', value: dollars(now.spent) }] : [{ name: 'Still to receive', value: dollars(now.owed), tone: now.owed ? 'warn' as const : 'good' as const }]),
            { name: now.gain < 0 ? 'Loss so far' : 'Gain so far', value: dollars(Math.abs(now.gain)), tone: now.gain < 0 ? 'danger' : 'good' },
          ]} />
        </View>
      )}
      {question}
    </Sheet>
  )
}
