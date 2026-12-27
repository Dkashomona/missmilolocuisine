import { View } from 'react-native'
import type { Ctx } from './App'
import { niceDay } from './dates'
import { dollars } from './money'
import { entriesOf, type Several } from './several'
import { Btn, Facts, Flat, s, Sheet, T } from './ui'

/** One question for all of them, with a way to correct or remove each one. */
export function SeveralSheet({ ctx, several, onChange, onEdit, onClose, onSave }: {
  ctx: Ctx; several: Several; onChange: (fills: Several['fills']) => void; onEdit: (i: number) => void; onClose: () => void; onSave: () => void
}) {
  const { fills, heard } = several
  const { entries } = entriesOf(several, ctx.rows.stores, ctx.admin, ctx.today)
  const spent = entries.reduce((n, e) => n + (e.kind === 'expense' ? e.amount : 0), 0)
  const sold = entries.reduce((n, e) => n + (e.kind === 'sale' ? e.amount : 0), 0)
  return (
    <Sheet title="Is this right?" sub={fills.length === 1 ? 'One left to save' : `${fills.length} to save, split by store`} onClose={onClose}
      foot={<View style={s.line}><Flat onPress={onClose}>Cancel</Flat><View style={{ flex: 1 }} /><Btn main style={{ minWidth: 150 }} onPress={onSave}>{fills.length === 1 ? 'Yes, save' : `Yes, save all ${fills.length}`}</Btn></View>}>
      {heard && <View style={s.box}><T small bold tone="muted">You said</T><T>{heard}</T></View>}
      {!!several.missed?.length && <T small tone="danger">{`No amount was heard for ${several.missed.join(' and ')}, so that is not in the list.`}</T>}
      <Facts rows={[...(spent ? [{ name: 'Spent in all', value: dollars(spent) }] : []), ...(sold ? [{ name: 'Sold in all', value: dollars(sold), tone: 'good' as const }] : [])]} />
      {fills.map((f, i) => {
        const e = entries[i]
        const place = f.kind === 'sale' ? 'Sale' : ctx.rows.stores.find((x) => x.id === f.storeId)?.name ?? (f.storeName ? `${f.storeName}${ctx.admin ? ' (new)' : ''}` : 'No store')
        const job = e.jobId && ctx.rows.jobs.find((j) => j.id === e.jobId)?.client
        return (
          <View key={i} style={s.box}>
            <View style={s.between}><T bold style={{ flex: 1, fontSize: 17 }}>{place}</T><T num tone={f.kind === 'sale' ? 'good' : undefined}>{dollars(e.amount)}</T></View>
            <T small tone="muted">{[e.category, `${e.method}${f.method === e.method ? '' : ' (not said)'}`, niceDay(e.date, ctx.today), job || (e.side === 'truck' ? 'Food truck' : 'Catering')].filter(Boolean).join(' · ')}</T>
            {e.items?.map((l, n) => <View key={n} style={s.between}><T small style={{ flex: 1 }}>{l.name}</T><T small num>{l.amount ? dollars(l.amount) : 'No price'}</T></View>)}
            <View style={s.line}>
              <Flat icon="edit" label={`Edit ${place}`} onPress={() => onEdit(i)}>Edit</Flat>
              <Flat icon="trash" danger label={`Remove ${place}`} onPress={() => onChange(fills.filter((_, n) => n !== i))}>Remove</Flat>
            </View>
          </View>
        )
      })}
    </Sheet>
  )
}
