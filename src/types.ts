/** Dates are local calendar days, "YYYY-MM-DD". Money is whole cents. */
export type Side = 'truck' | 'catering'
export type Kind = 'sale' | 'expense'

export const SALE_METHODS = ['DoorDash', 'Square', 'Cash', 'Cash App', 'Venmo'] as const
export const EXPENSE_METHODS = ['Card', 'Cash', 'Cash App', 'Venmo'] as const
export type Method = (typeof SALE_METHODS)[number] | (typeof EXPENSE_METHODS)[number]

export const CATEGORIES = ['Food', 'Supplies', 'Gas', 'Staff', 'Fees and permits', 'Repairs', 'Other'] as const
export type Category = (typeof CATEGORIES)[number]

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
  category?: Category
  note?: string
  /** Path of the receipt picture in Firebase Storage. */
  photo?: string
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

export interface Job {
  id: string
  client: string
  phone?: string
  date: string
  time?: string
  place?: string
  guests: number
  requests?: string
  prepMinutes: number
  price: number
  status: JobStatus
  reminders: Reminder[]
}

export interface Collections {
  entries: Entry
  stores: Store
  jobs: Job
}
export type CollectionName = keyof Collections
