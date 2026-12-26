import { useEffect, useState, type FormEvent } from 'react'
import type { Ctx } from './App'
import { newId, type Backend } from './data/backend'
import { moneyInput, parseMoney } from './money'
import { shrinkPhoto } from './photo'
import { CATEGORIES, EXPENSE_METHODS, SALE_METHODS, type Entry, type Kind, type Method, type Side } from './types'
import { Chips, Sheet } from './ui'

export type EntryDraft = Entry | { kind: Kind; side?: Side; jobId?: string }

const TRUCK = 'truck'
const NEW_STORE = 'new'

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
  const [target, setTarget] = useState(draft.side === 'catering' ? draft.jobId ?? '' : TRUCK)
  const [storeId, setStoreId] = useState(old?.storeId ?? '')
  const [storeName, setStoreName] = useState('')
  const [category, setCategory] = useState(old?.category ?? 'Food')
  const [note, setNote] = useState(old?.note ?? '')
  const [photo, setPhoto] = useState(old?.photo)
  const [picture, setPicture] = useState<{ blob: Blob; url: string }>()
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
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url) }, [picture])

  const stores = ctx.rows.stores.filter((s) => s.active || s.id === old?.storeId).sort((a, b) => a.name.localeCompare(b.name))
  const jobs = ctx.rows.jobs.filter((j) => j.status !== 'Cancelled' || j.id === target).sort((a, b) => b.date.localeCompare(a.date))

  const pickPhoto = async (file?: File) => {
    if (!file) return
    setError('')
    try {
      const blob = await shrinkPhoto(file)
      setPicture({ blob, url: URL.createObjectURL(blob) })
    } catch {
      setError('This picture could not be read. Try taking it again.')
    }
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    const cents = parseMoney(amount)
    if (!cents) return setError('Type the amount, like 45.50')
    if (!date) return setError('Pick the day.')
    const newName = storeName.trim()
    if (kind === 'expense' && storeId === NEW_STORE && !newName) return setError('Type the store name.')

    const id = old?.id ?? newId()
    let path = photo
    if (picture) {
      setBusy(true)
      setError('')
      try {
        path = await backend.savePhoto(newId(), picture.blob)
      } catch {
        setBusy(false)
        return setError('The photo did not upload. Check the connection and save again, or remove the photo.')
      }
    }
    let store: string | undefined = storeId || undefined
    if (store === NEW_STORE) {
      const same = ctx.rows.stores.find((s) => s.name.toLowerCase() === newName.toLowerCase())
      store = same?.id ?? newId()
      if (!same) ctx.save('stores', { id: store, name: newName, active: true })
    }
    if (old?.photo && old.photo !== path) backend.removePhoto(old.photo).catch(() => {})
    onSave({
      id, kind, date, method, amount: cents,
      side: target === TRUCK ? 'truck' : 'catering',
      jobId: target === TRUCK ? undefined : target,
      storeId: kind === 'expense' ? store : undefined,
      category: kind === 'expense' ? category : undefined,
      note: note.trim() || undefined,
      photo: path,
      createdAt: old?.createdAt ?? Date.now(),
    })
  }

  const shown = picture?.url ?? (photo ? photoUrl : '')
  return (
    <Sheet title={`${old ? 'Change' : 'Add'} ${kind === 'sale' ? 'sale' : 'expense'}`} onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <label className="field amount">Amount in dollars
          <input id="amount" inputMode="decimal" autoComplete="off" autoFocus={!old} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <Chips label={kind === 'sale' ? 'Paid by' : 'We paid with'} options={methods} value={method} onPick={setMethod} />
        <div className="two">
          <label className="field">Day<input id="day" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="field">For
            <select id="target" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value={TRUCK}>Food truck</option>
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.client}</option>)}
            </select>
          </label>
        </div>
        {kind === 'expense' && (
          <>
            <label className="field">Store
              <select id="store" value={storeId} onChange={(e) => setStoreId(e.target.value)}>
                <option value="">No store</option>
                {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                {ctx.admin && <option value={NEW_STORE}>New store…</option>}
              </select>
            </label>
            {storeId === NEW_STORE && (
              <label className="field">New store name<input id="store-name" value={storeName} onChange={(e) => setStoreName(e.target.value)} /></label>
            )}
            <Chips label="What for" options={CATEGORIES} value={category} onPick={setCategory} />
            {shown && <img className="photo" src={shown} alt="Receipt" />}
            <div className="two">
              <label className="filebtn">{picture || photo ? 'Change photo' : 'Receipt photo'}
                <input id="photo" type="file" accept="image/*" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = '' }} />
              </label>
              {(picture || photo) && (
                <button type="button" onClick={() => { if (picture) setPicture(undefined); else setPhoto(undefined) }}>Remove photo</button>
              )}
            </div>
          </>
        )}
        <label className="field">Note<input id="note" value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {error && <p className="bad" role="alert">{error}</p>}
        <div className="actions">
          {old && <button type="button" className="danger" disabled={busy} onClick={() => onDelete(old)}>Delete</button>}
          <button className="primary" disabled={busy}>{busy ? 'Saving photo…' : 'Save'}</button>
        </div>
      </form>
    </Sheet>
  )
}
