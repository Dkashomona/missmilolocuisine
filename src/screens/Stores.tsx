import { useState, type FormEvent } from 'react'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { storeSpending } from '../reports'
import type { Store } from '../types'
import { Sheet } from '../ui'

export function Stores({ rows, today, admin, save }: Ctx) {
  const [open, setOpen] = useState<Store | 'new'>()
  const list = rows.stores
    .map((store) => ({ store, ...storeSpending(store.id, rows.entries) }))
    .sort((a, b) => Number(b.store.active) - Number(a.store.active) || b.spent - a.spent || a.store.name.localeCompare(b.store.name))
  return (
    <>
      <div className="head"><h1>Stores</h1>{admin && <button className="primary" onClick={() => setOpen('new')}>Add store</button>}</div>
      {list.length ? (
        <section className="card">
          <ul className="rows">
            {list.map(({ store, spent, visits, last }) => (
              <li key={store.id}>
                <button className="row" disabled={!admin} style={{ opacity: store.active ? 1 : 0.6 }} onClick={() => setOpen(store)}>
                  <span>
                    <b>{store.name}</b>
                    <span className="muted small">
                      {[!store.active && 'Hidden', store.place, visits ? `${visits} ${visits === 1 ? 'purchase' : 'purchases'}, last ${niceDay(last, today)}` : 'No purchases yet'].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="num">{dollars(spent)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="card empty"><h2>No stores yet</h2><p className="muted">{admin ? 'Add the places where you buy food.' : 'Ask the admin to add the places where you buy food.'}</p></section>
      )}
      {!admin && <p className="muted small">Only the admin can change the store list.</p>}
      {open && (
        <StoreForm stores={rows.stores} store={open === 'new' ? undefined : open} onClose={() => setOpen(undefined)}
          onSave={(s) => { save('stores', s); setOpen(undefined) }} />
      )}
    </>
  )
}

function StoreForm({ stores, store, onClose, onSave }: {
  stores: Store[]; store?: Store; onClose: () => void; onSave: (s: Store) => void
}) {
  const [name, setName] = useState(store?.name ?? '')
  const [place, setPlace] = useState(store?.place ?? '')
  const [error, setError] = useState('')
  const build = (active: boolean): Store => ({ id: store?.id ?? newId(), name: name.trim(), place: place.trim() || undefined, active })
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (!name.trim()) return setError('Type the store name.')
    if (stores.some((s) => s.id !== store?.id && s.name.toLowerCase() === name.trim().toLowerCase())) return setError('That store is already on the list.')
    onSave(build(store?.active ?? true))
  }
  return (
    <Sheet title={store ? 'Change store' : 'Add store'} onClose={onClose}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <label className="field">Store name<input id="new-store" autoFocus={!store} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Address or area<input id="store-place" value={place} onChange={(e) => setPlace(e.target.value)} /></label>
        {error && <p className="bad" role="alert">{error}</p>}
        <div className="actions">
          {store && <button type="button" onClick={() => onSave({ ...store, active: !store.active })}>{store.active ? 'Hide' : 'Show again'}</button>}
          <button className="primary">Save</button>
        </div>
        {store?.active && <p className="muted small">Hiding keeps past purchases and takes the store out of the expense form.</p>}
      </form>
    </Sheet>
  )
}
