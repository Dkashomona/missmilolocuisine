import { useEffect, useRef, useState } from 'react'
import { Image, Platform, Pressable, useWindowDimensions, View } from 'react-native'
import type { Ctx } from './App'
import { newId, type Backend } from './data/backend'
import { DateInput } from './DateInput'
import { niceDay } from './dates'
import { dollars, moneyInput, parseMoney } from './money'
import { getPhoto } from './photo'
import { canRead, readText } from './platform/read-receipt'
import { parseReceipt } from './receipt'
import { jobMoney, withTax } from './reports'
import { CATEGORIES, EXPENSE_METHODS, SALE_METHODS, type Entry, type Kind, type Method, type Side } from './types'
import { Actions, Chips, Facts, Field, Flat, Labeled, s, Select, Sheet, T, Two, Working } from './ui'
import { same, spelled, WordField, wordList } from './WordField'

export type EntryDraft = Entry | { kind: Kind; side?: Side; jobId?: string }

const TRUCK = 'truck'
const NEW_STORE = 'new'
/** Catering money that belongs to no single job, like trays bought for all of them. */
const GENERAL = ''
/** A catering customer never pays through DoorDash. */
const JOB_METHODS: readonly Method[] = ['Cash', 'Cash App', 'Venmo', 'Square']

export function EntryForm({ ctx, backend, draft, onClose, onSave, onDelete }: {
  ctx: Ctx; backend: Backend; draft: EntryDraft
  onClose: () => void; onSave: (e: Entry) => void; onDelete: (e: Entry) => void
}) {
  const old = 'id' in draft ? draft : undefined
  const { kind } = draft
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
  const [picture, setPicture] = useState<string>()
  const [photoUrl, setPhotoUrl] = useState('')
  const [large, setLarge] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'' | 'reading' | 'saving'>('')
  const [read, setRead] = useState('')
  const reading = useRef(0)
  const wide = useWindowDimensions().width >= 480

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

  const scan = async (picked: string) => {
    const mine = ++reading.current
    setBusy('reading')
    setRead('')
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
      setRead(total ? `I read ${facts}. Check it before you save.` : `I could not read the total${facts ? `, only ${facts}` : ''}. Type the amount. The photo is attached.`)
    } catch {
      if (mine === reading.current) setRead('I could not read this receipt. Type the amount. The photo is attached.')
    } finally {
      if (mine === reading.current) setBusy('')
    }
  }
  const addPhoto = async (from: 'camera' | 'library', andRead: boolean) => {
    setError('')
    setRead('')
    try {
      const got = await getPhoto(from)
      if (!got) return
      setPicture(got)
      if (andRead && canRead()) await scan(got)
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
    if (picture) setPicture(undefined)
    else setPhoto(undefined)
  }

  const submit = async () => {
    if (!cents) return setError('Type the amount, like 45.50')
    if (!date) return setError('Pick the day.')
    if (kind === 'sale' && !old && target === GENERAL) return setError('Pick the job this payment is for.')
    const newName = storeName.trim()
    if (kind === 'expense' && storeId === NEW_STORE && !newName) return setError('Type the store name.')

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
      const same = rows.stores.find((x) => x.name.toLowerCase() === newName.toLowerCase())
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
      note: note.trim() || undefined,
      photo: path,
      createdAt: old?.createdAt ?? Date.now(),
    })
  }

  const shown = picture ?? (photo ? photoUrl : '')
  const day = <Labeled label="Day"><DateInput id="day" label="Day" value={date} onChange={setDate} /></Labeled>
  const who = (
    <Select id="target" label="For" value={target} onPick={pickTarget}
      options={[{ value: TRUCK, name: 'Food truck' }, { value: GENERAL, name: kind === 'sale' && !old ? 'Pick the catering job' : 'Catering, no single job' }, ...jobs.map((j) => ({ value: j.id, name: j.client }))]} />
  )
  return (
    <Sheet title={`${old ? 'Edit' : 'Add'} ${kind === 'expense' ? 'expense' : target === TRUCK ? 'sale' : 'payment'}`} sub={job?.client} onClose={onClose}
      foot={busy === 'saving' ? <Working>Saving your receipt photo…</Working> : <Actions error={error} busy={busy !== ''} onCancel={onClose} onSave={submit} onDelete={old && (() => onDelete(old))} />}>
      {kind === 'expense' && (
        <View style={s.box}>
          {shown !== '' && (
            <Pressable accessibilityRole="button" accessibilityLabel={large ? 'Make the receipt small' : 'Make the receipt large'} onPress={() => setLarge(!large)}>
              <Image source={{ uri: shown }} accessibilityLabel="Receipt" resizeMode="contain" style={{ width: '100%', height: large ? 460 : 140, borderRadius: 8 }} />
            </Pressable>
          )}
          {busy === 'reading' ? <Working>Reading your receipt…</Working> : read !== '' && <T small tone="main" role="status">{read}</T>}
          <Two>
            {picture || photo ? <Flat style={s.half} icon="trash" onPress={removePhoto}>Remove photo</Flat> : (
              <>
                <Flat style={s.half} icon="scan" onPress={() => addPhoto(Platform.OS === 'web' ? 'library' : 'camera', true)}>Scan receipt</Flat>
                <Flat style={s.half} icon="photo" onPress={() => addPhoto('library', false)}>Only a photo</Flat>
              </>
            )}
          </Two>
          {!picture && !photo && canRead() && <T small tone="muted">A scan fills in the store, amount and day for you to check.</T>}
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
        </>
      )}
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
    </Sheet>
  )
}
