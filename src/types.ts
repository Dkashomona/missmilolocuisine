/** Dates are local calendar days, "YYYY-MM-DD". Money is whole cents. */
export type Side = 'truck' | 'catering'
export type Kind = 'sale' | 'expense'

export const SALE_METHODS = ['DoorDash', 'Square', 'Cash', 'Cash App', 'Venmo'] as const
export const EXPENSE_METHODS = ['Card', 'Cash', 'Cash App', 'Venmo'] as const
export type Method = (typeof SALE_METHODS)[number] | (typeof EXPENSE_METHODS)[number]

/** The words the list starts with. Every new one that is typed joins them. */
export const CATEGORIES = ['Food', 'Supplies', 'Gas', 'Staff', 'Fees and permits', 'Repairs', 'Other'] as const

export const JOB_STATUSES = ['Asking', 'Booked', 'Done', 'Cancelled'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export interface Entry {
  id: string
  kind: Kind
  side: Side
  date: string
  amount: number
  method: Method
  /** Set when side is "catering". */
  jobId?: string
  storeId?: string
  /** What an expense was for, in the words of the team. */
  category?: string
  /** What was on the receipt, as the reader saw it. */
  items?: Line[]
  note?: string
  /** Path of the receipt picture in Firebase Storage. */
  photo?: string
  /** The sales tax inside a payment. Worked out from the job each time the app reads its data, never saved. */
  tax?: number
  createdAt: number
}

export interface Store {
  id: string
  name: string
  place?: string
  active: boolean
}

export interface Reminder {
  id: string
  text: string
  date: string
  done: boolean
}

/** A name with a price, like an extra item or a fee. */
export interface Line {
  name: string
  amount: number
  /** Only on receipt items: the everyday name, like "Rice" for "GV RICE 20LB". */
  plain?: string
  /** How much was bought in all, in `unit`. */
  qty?: number
  unit?: Unit
}
export type Unit = 'lb' | 'gal' | 'each'

export interface Job {
  id: string
  client: string
  phone?: string
  email?: string
  date: string
  time?: string
  place?: string
  guests: number
  requests?: string
  packageId?: string
  /** Copied from the package, so an old quote stays right when the package changes. */
  packageName?: string
  includes?: string
  prepMinutes: number
  /** Sales tax added on top of the price, in hundredths of a percent: 6% is 600. */
  taxRate?: number
  /** Everything before tax: the food and the lines in `fees`. */
  price: number
  /** Extra items and fees. They are already inside the price. */
  fees?: Line[]
  status: JobStatus
  reminders: Reminder[]
}

/** A catering menu with a price, written by the admin. */
export interface Package {
  id: string
  name: string
  /** 0 while the admin has not set it. */
  price: number
  per: 'guest' | 'event'
  minGuests?: number
  /** One item on each line. */
  includes?: string
  active: boolean
}

export const PLACES = { bank: 'In the bank', cash: 'Cash in hand', cashApp: 'Cash App', venmo: 'Venmo', waiting: 'DoorDash and Square, not paid out yet' } as const
export type Place = keyof typeof PLACES

/** What the admin really counted on one day. */
/** `fresh` means the admin cleared the difference here, so nothing before this count is compared any more. */
export type Check = { id: string; date: string; createdAt: number; fresh?: boolean } & Record<Place, number>

/** The words the list starts with. Every reason that is typed joins them. */
export const OUT_REASONS = ['App fees', 'Taken for home', 'Loan or debt', 'Tax', 'Lost or stolen', 'Other'] as const
export const IN_REASONS = ['Own money put in', 'Loan received', 'Gift', 'Money back from a store', 'Other'] as const

/** Money that moved without being a sale or a business expense. */
export interface Move {
  id: string
  dir: 'out' | 'in'
  date: string
  amount: number
  /** The admin's own words, or one of the first ones above. */
  reason: string
  /** Where the money is, or where it was taken from. Money typed in before this was asked has none. */
  place?: Place
  note?: string
  createdAt: number
}

/** Reasons the admin took off the list. There is only one, with the id "main". Past money keeps its words. */
export interface Reasons { id: string; hidden: string[] }

/** A day we cannot cater. The id is the date, so a day is never listed twice. */
export interface DayOff {
  id: string
  note?: string
}

/** What customers see on a PDF besides the job. There is only one, with the id "main". */
export interface Business {
  id: string
  phone?: string
  email?: string
  address?: string
  howToPay?: string
  terms?: string
  /** Items a customer can add for more money. */
  extras?: Line[]
  /** The serving fee by number of guests. */
  serving?: { from: number; to: number; fee: number }[]
  deposit?: number
  /** The rest is due this many days before the event. */
  finalDays?: number
  /** Offered on every new job. Hundredths of a percent. */
  taxRate?: number
  /** Words the admin took off the "What for" list of expenses. */
  hiddenWhat?: string[]
  /** Receipt items that the admin gave another name, by their key. */
  itemNames?: Record<string, string>
}

export interface Collections {
  business: Business
  daysOff: DayOff
  packages: Package
  checks: Check
  moves: Move
  reasons: Reasons
  entries: Entry
  stores: Store
  jobs: Job
}
export type CollectionName = keyof Collections
