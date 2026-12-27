import { useState } from 'react'
import { View } from 'react-native'
import type { Ctx } from '../App'
import { newId } from '../data/backend'
import { niceDay } from '../dates'
import { dollars } from '../money'
import { storeSpending } from '../reports'
import type { Store } from '../types'
import { sameName } from '../smart'
import { Actions, Btn, Card, Field, Flat, Fold, Head, LineTools, Row, s, Sheet, T } from '../ui'

export function Stores({ rows, today, admin, save, drop, openList }: Ctx) {
  const [open, setOpen] = useState<Store | 'new'>()
  const list = rows.stores
    .map((store) => ({ store, ...storeSpending(store.id, rows.entries) }))
    .sort((a, b) => Number(b.store.active) - Number(a.store.active) || b.spent - a.spent || a.store.name.localeCompare(b.store.name))
  return (
    <>
      <Head><T h1>Stores</T>{admin && <Btn main onPress={() => setOpen('new')}>Add store</Btn>}</Head>
      {list.length ? (
        <Fold title="Your stores" note={String(list.length)}>
          {list.map(({ store, spent, visits, last }, i) => (
            <View key={store.id} style={i > 0 && s.above}>
            <Row first faded={!store.active} title={store.name} onPress={() => openList({
                title: store.name, pick: (e) => e.storeId === store.id && e.kind === 'expense', empty: 'No purchases yet.',
                action: admin ? { name: 'Change store', run: () => setOpen(store) } : undefined,
              })}
              detail={[!store.active && 'Hidden', store.place, visits ? `${visits} ${visits === 1 ? 'purchase' : 'purchases'}, last ${niceDay(last, today)}` : 'No purchases yet'].filter(Boolean).join(' · ')}
              right={<T num>{dollars(spent)}</T>} />
            {/* A store with purchases is only hidden, so the purchases keep their store name. */}
            {admin && <LineTools what={store.name} onEdit={() => setOpen(store)}
              ask={visits ? `Take ${store.name} off your list? Its ${visits === 1 ? 'purchase stays' : `${visits} purchases stay`} in your totals.` : `Delete ${store.name}?`}
              onDelete={!visits ? () => drop('stores', store) : store.active ? () => save('stores', { ...store, active: false }) : undefined} />}
            </View>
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
    if (stores.some((x) => x.id !== store?.id && sameName(x.name, name))) return setError('That store is already on the list.')
    onSave(build(store?.active ?? true))
  }
  return (
    <Sheet title={store ? 'Change store' : 'Add store'} onClose={onClose} foot={<Actions error={error} onCancel={onClose} onSave={submit} />}>
      <Field id="new-store" label="Store name" autoFocus={!store} value={name} onChangeText={setName} onSubmitEditing={submit} />
      <Field id="store-place" label="Address or area" value={place} onChangeText={setPlace} onSubmitEditing={submit} />
      {store && <Flat onPress={() => onSave({ ...store, active: !store.active })}>{store.active ? 'Hide this store' : 'Show again'}</Flat>}
      {store?.active && <T small tone="muted">Hiding keeps past purchases and takes the store out of the expense form.</T>}
    </Sheet>
  )
}
