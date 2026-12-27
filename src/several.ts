import { newId } from './data/backend'
import { sameName, type Fill } from './smart'
import { EXPENSE_METHODS, SALE_METHODS, type Entry, type Kind, type Side, type Store } from './types'

/** Sales and purchases that were told in one recording. */
export interface Several { fills: (Fill & { kind: Kind })[]; heard?: string; /** Stores that were named without an amount. */ missed?: string[]; side: Side; jobId?: string }

/** Everything that was said, ready to be saved, and the stores that are new. */
export function entriesOf({ fills, side, jobId }: Several, known: Store[], admin: boolean, today: string): { entries: Entry[]; stores: Store[] } {
  const stores: Store[] = []
  const entries = fills.map((f, i): Entry => {
    let storeId = f.storeId
    if (f.kind === 'expense' && !storeId && f.storeName) {
      const like = (x: Store) => sameName(x.name, f.storeName!)
      storeId = [...known, ...stores].find(like)?.id
      if (!storeId && admin) stores.push({ id: storeId = newId(), name: f.storeName, active: true })
    }
    const list = f.kind === 'sale' ? SALE_METHODS : EXPENSE_METHODS
    const to = f.target === 'truck' ? { side: 'truck' as const } : f.target ? { side: 'catering' as const, jobId: f.target } : { side, jobId }
    // Only the admin adds stores, so the name is kept in the note.
    const note = [f.kind === 'expense' && !storeId && f.storeName, f.note].filter(Boolean).join('. ')
    return {
      id: newId(), kind: f.kind, ...to, date: f.date ?? today, amount: f.amount!, method: list.find((m) => m === f.method) ?? (f.kind === 'sale' ? 'Cash' : 'Card'),
      ...(f.kind === 'expense' ? { storeId, category: f.what ?? 'Other', items: f.items.length ? f.items : undefined } : {}),
      note: note || undefined, createdAt: Date.now() + i,
    }
  })
  return { entries, stores }
}
