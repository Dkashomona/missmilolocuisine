import { useState } from 'react'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { storeSpending } from '../reports'
import type { Store } from '../types'
import { Btn, Card, Field, Fold, Head, Row, s, Sheet, T, Two } from '../ui'

export function Stores({ rows, today, admin, save, openList }: Ctx) {
  const [open, setOpen] = useState<Store | 'new'>()
  const list = rows.stores
    .map((store) => ({ store, ...storeSpending(store.id, rows.entries) }))
    .sort((a, b) => Number(b.store.active) - Number(a.store.active) || b.spent - a.spent || a.store.name.localeCompare(b.store.name))
  return (
    <>
      <Head><T h1>Stores</T>{admin && <Btn gold onPress={() => setOpen('new')}>Add store</Btn>}</Head>
      {list.length ? (
        <Fold title="Your stores" note={String(list.length)}>
          {list.map(({ store, spent, visits, last }, i) => (
            <Row key={store.id} first={!i} faded={!store.active} title={store.name} onPress={() => openList({
                title: store.name, pick: (e) => e.storeId === store.id && e.kind === 'expense', empty: 'No purchases yet.',
                action: admin ? { name: 'Change store', run: () => setOpen(store) } : undefined,
              })}
              detail={[!store.active && 'Hidden', store.place, visits ? `${visits} ${visits === 1 ? 'purchase' : 'purchases'}, last ${niceDay(last, today)}` : 'No purchases yet'].filter(Boolean).join(' · ')}
              right={<T num>{dollars(spent)}</T>} />
          ))}
        </Fold>
      ) : (
        <Card title="No stores yet"><T tone="muted">{admin ? 'Add the places where you buy food.' : 'Ask the admin to add the places where you buy food.'}</T></Card>
      )}
      {!admin && <T small tone="muted">Only the admin can change the store list.</T>}
      {open && (
        <StoreForm stores={rows.stores} store={open === 'new' ? undefined : open} onClose={() => setOpen(undefined)}
          onSave={(x) => { save('stores', x); setOpen(undefined) }} />
      )}
    </>
  )
}

function StoreForm({ stores, store, onClose, onSave }: {
  stores: Store[]; store?: Store; onClose: () => void; onSave: (store: Store) => void
}) {
  const [name, setName] = useState(store?.name ?? '')
  const [place, setPlace] = useState(store?.place ?? '')
  const [error, setError] = useState('')
  const build = (active: boolean): Store => ({ id: store?.id ?? newId(), name: name.trim(), place: place.trim() || undefined, active })
  const submit = () => {
    if (!name.trim()) return setError('Type the store name.')
    if (stores.some((x) => x.id !== store?.id && x.name.toLowerCase() === name.trim().toLowerCase())) return setError('That store is already on the list.')
    onSave(build(store?.active ?? true))
  }
  return (
    <Sheet title={store ? 'Change store' : 'Add store'} onClose={onClose}>
      <Field id="new-store" label="Store name" autoFocus={!store} value={name} onChangeText={setName} onSubmitEditing={submit} />
      <Field id="store-place" label="Address or area" value={place} onChangeText={setPlace} onSubmitEditing={submit} />
      {error !== '' && <T tone="danger" role="alert">{error}</T>}
      <Two>
        {store && <Btn style={s.half} onPress={() => onSave({ ...store, active: !store.active })}>{store.active ? 'Hide' : 'Show again'}</Btn>}
        <Btn gold style={s.half} onPress={submit}>Save</Btn>
      </Two>
      {store?.active && <T small tone="muted">Hiding keeps past purchases and takes the store out of the expense form.</T>}
    </Sheet>
  )
}
