import type { Business, Line, Package } from './types'

// The printed catering menu of Miss Milolo Cuisine. The admin adds it to the app with one tap and then changes anything.
const items = (text: string) => text.split(', ').join('\n')
const pack = (n: number, includes: string): Package => ({ id: `menu-${n}`, name: `Package ${n}`, price: 0, per: 'guest', includes: items(includes), active: true })

export const MENU_PACKAGES: Package[] = [
  pack(1, 'Grilled Chicken, Fried Plantains, Jollof Rice, Fried Rice, Beef Kebabs, Fried Fish, Beans, Cassava Leaves, Fresh Fruits, Salad, Samosa, Puff Puff (Beignets), Kwanga'),
  pack(2, 'Yellow Fried Rice, Plantains, Ribs, Puff Puff (Beignets), Samosa, Fruits, Chicken, Cassava Leaves'),
  pack(3, 'Grilled Goat, Beef Kebabs, Grilled Ribs, Grilled Chicken, Jollof Rice, Fried Rice, Fried Plantains, Beans Stew, Cassava Leaves, Kwanga, Samosa, Puff Puff (Beignets), Salad, Fried Fish'),
]

const EXTRAS: Line[] = items(
  'Grilled Goat Meat, Grilled Ribs, Goat Stew, Chicken Stew, Chicken Wings, Spinach, Fried Potatoes, Fumbwa, Fufu, French Fries, Grilled Fish, Poulet Mayo (Chicken Mayo), Grilled Pork, Beef Stew, Boulet (Meatballs), Ndendo (Turkey Tail), Mbika (Egusi Soup), Biteku Teku, Spaghetti, Pomme Sautee, Makayabu, Waffles (Gaufres)',
).split('\n').map((name) => ({ name, amount: 0 }))

const TERMS = `Everything is purchased through us. We provide all food and necessary items.
Transportation fee: varies based on distance.
Out-of-state events: the client provides one night of Airbnb accommodation for our team.
Cancellation with 60 days' notice: full refund of any payments made beyond the deposit.
Cancellation with 30 days' notice: 50% refund of any payments made beyond the deposit.
Follow us on Facebook and Instagram: Miss Milolo Cuisine`

/** Adds the printed menu. What the admin already typed stays. */
export const withMenu = (b?: Business): Business => ({
  ...b,
  id: 'main',
  terms: b?.terms ? `${b.terms}\n${TERMS}` : TERMS,
  extras: EXTRAS,
  serving: [{ from: 100, to: 150, fee: 20000 }, { from: 200, to: 300, fee: 35000 }],
  deposit: 50000,
  finalDays: 14,
})

export const SERVING = 'Serving fee'
export const TRANSPORT = 'Transportation fee'
/** The serving fee for this many guests, or 0 when no range fits. */
export const servingFee = (b: Business | undefined, guests: number) => b?.serving?.find((r) => guests >= r.from && guests <= r.to)?.fee ?? 0
export const sumLines = (lines: Line[] = []) => lines.reduce((sum, l) => sum + l.amount, 0)
