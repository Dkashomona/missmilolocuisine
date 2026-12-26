import { useEffect, useState } from 'react'
import { Image, Platform } from 'react-native'
import type { Ctx } from './App'
import { newId, type Backend } from './data/backend'
import { moneyInput, parseMoney } from './money'
import { getPhoto } from './photo'
import { DateInput } from './DateInput'
import { CATEGORIES, EXPENSE_METHODS, SALE_METHODS, type Entry, type Kind, type Method, type Side } from './types'
import { Btn, Chips, Field, Labeled, s, Select, Sheet, T, Two } from './ui'

export type EntryDraft = Entry | { kind: Kind; side?: Side; jobId?: string }

const TRUCK = 'truck'
const NEW_STORE = 'new'
/** Catering money that belongs to no single job, like trays bought for all of them. */
const GENERAL = ''

export function EntryForm({ ctx, backend, draft, onClose, onSave, onDelete }: {
  ctx: Ctx; backend: Backend; draft: EntryDraft
  onClose: () => void; onSave: (e: Entry) => void; onDelete: (e: Entry) => void
}) {
  const old = 'id' in draft ? draft : undefined
  const { kind } = draft
  const methods: readonly Method[] = kind === 'sale' ? SALE_METHODS : EXPENSE_METHODS
  const [amount, setAmount] = useState(moneyInput(old?.amount ?? 0))
  const [method, setMethod] = useState<Method>(old?.method ?? methods[0])
  const [date, setDate] = useState(old?.date ?? ctx.today)
  const [target, setTarget] = useState(draft.side === 'catering' ? draft.jobId ?? GENERAL : TRUCK)
  const [storeId, setStoreId] = useState(old?.storeId ?? '')
  const [storeName, setStoreName] = useState('')
  const [category, setCategory] = useState(old?.category ?? 'Food')
  const [note, setNote] = useState(old?.note ?? '')
  const [photo, setPhoto] = useState(old?.photo)
  const [picture, setPicture] = useState<string>()
  const [photoUrl, setPhotoUrl] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!photo) return
    let gone = false
    backend.photoUrl(photo)
      .then((u) => { if (!gone) setPhotoUrl(u) })
      .catch(() => { if (!gone) setError('The receipt photo could not be opened. Check the connection.') })
    return () => { gone = true }
  }, [backend, photo])

  const stores = ctx.rows.stores.filter((x) => x.active || x.id === old?.storeId).sort((a, b) => a.name.localeCompare(b.name))
  const jobs = ctx.rows.jobs.filter((j) => j.status !== 'Cancelled' || j.id === target).sort((a, b) => b.date.localeCompare(a.date))

  const pickPhoto = async (from: 'camera' | 'library') => {
    setError('')
    try {
      const picked = await getPhoto(from)
      if (picked) setPicture(picked)
    } catch (e) {
      setError((e as Error).message === 'camera'
        ? 'The camera is not allowed. Turn it on for this app in the phone settings, or choose a photo.'
        : 'This picture could not be read. Try taking it again.')
    }
  }

  const submit = async () => {
    const cents = parseMoney(amount)
    if (!cents) return setError('Type the amount, like 45.50')
    if (!date) return setError('Pick the day.')
    if (kind === 'sale' && !old && target === GENERAL) return setError('Pick the job this payment is for.')
    const newName = storeName.trim()
    if (kind === 'expense' && storeId === NEW_STORE && !newName) return setError('Type the store name.')

    const id = old?.id ?? newId()
    let path = photo
    if (picture) {
      setBusy(true)
      setError('')
      try {
        path = await backend.savePhoto(newId(), picture)
      } catch {
        setBusy(false)
        return setError('The photo did not upload. Check the connection and save again, or remove the photo.')
      }
    }
    let store: string | undefined = storeId || undefined
    if (store === NEW_STORE) {
      const same = ctx.rows.stores.find((x) => x.name.toLowerCase() === newName.toLowerCase())
      store = same?.id ?? newId()
      if (!same) ctx.save('stores', { id: store, name: newName, active: true })
    }
    if (old?.photo && old.photo !== path) backend.removePhoto(old.photo).catch(() => {})
    onSave({
      id, kind, date, method, amount: cents,
      side: target === TRUCK ? 'truck' : 'catering',
      jobId: target === TRUCK || target === GENERAL ? undefined : target,
      storeId: kind === 'expense' ? store : undefined,
      category: kind === 'expense' ? category : undefined,
      note: note.trim() || undefined,
      photo: path,
      createdAt: old?.createdAt ?? Date.now(),
    })
  }

  const shown = picture ?? (photo ? photoUrl : '')
  return (
    <Sheet title={`${old ? 'Change' : 'Add'} ${kind === 'sale' ? 'sale' : 'expense'}`} onClose={onClose}>
      <Field id="amount" label="Amount in dollars" inputMode="decimal" autoComplete="off" autoFocus={!old} placeholder="0.00" value={amount} onChangeText={setAmount}
        look={{ fontSize: 28, fontWeight: '800' }} />
      <Chips label={kind === 'sale' ? 'Paid by' : 'We paid with'} options={methods} value={method} onPick={setMethod} />
      <Labeled label="Day"><DateInput id="day" label="Day" value={date} onChange={setDate} /></Labeled>
      <Select id="target" label="For" value={target} onPick={setTarget} options={[{ value: TRUCK, name: 'Food truck' }, { value: GENERAL, name: kind === 'sale' && !old ? 'Pick the catering job' : 'Catering, no single job' }, ...jobs.map((j) => ({ value: j.id, name: j.client }))]} />
      {kind === 'expense' && target === GENERAL && <T small tone="muted">Pick a job to count this in the gain of that job.</T>}
      {kind === 'expense' && (
        <>
          <Select id="store" label="Store" value={storeId} onPick={setStoreId}
            options={[{ value: '', name: 'No store' }, ...stores.map((x) => ({ value: x.id, name: x.name })), ...(ctx.admin ? [{ value: NEW_STORE, name: 'New store…' }] : [])]} />
          {storeId === NEW_STORE && <Field id="store-name" label="New store name" value={storeName} onChangeText={setStoreName} />}
          <Chips label="What for" options={CATEGORIES} value={category} onPick={setCategory} />
          <T small tone="muted">Receipt photo</T>
          {shown !== '' && <Image source={{ uri: shown }} accessibilityLabel="Receipt" resizeMode="contain" style={{ width: '100%', height: 280, borderRadius: 10 }} />}
          <Two>
            {Platform.OS !== 'web' && <Btn style={s.half} onPress={() => pickPhoto('camera')}>Take photo</Btn>}
            <Btn style={s.half} onPress={() => pickPhoto('library')}>Choose photo</Btn>
          </Two>
          {(picture || photo) && <Btn onPress={() => { if (picture) setPicture(undefined); else setPhoto(undefined) }}>Remove photo</Btn>}
        </>
      )}
      <Field id="note" label="Note" value={note} onChangeText={setNote} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {old && <Btn danger style={s.half} disabled={busy} onPress={() => onDelete(old)}>Delete</Btn>}
        <Btn gold style={s.half} disabled={busy} onPress={submit}>{busy ? 'Saving photo…' : 'Save'}</Btn>
      </Two>
    </Sheet>
  )
}
