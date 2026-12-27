import { getRandomBytes } from 'expo-crypto'
import type { Answer, Question } from '../smart'
import type { CollectionName, Collections, Entry, Job, Store } from '../types'

export type Role = 'admin' | 'staff'
export type Rows = { [K in CollectionName]: Collections[K][] }

export interface Person {
  email: string
  name: string
}
export interface Member extends Person {
  role: Role
}

/** Who may open the app. Only the admin gets this. */
export interface Team {
  watch(next: (team: { members: Member[]; asking: Person[] }) => void, fail: (e: Error) => void): () => void
  /** Lets someone in, or changes their role. */
  set(member: Member): Promise<void>
  remove(email: string): Promise<void>
  /** Clears a request without letting the person in. */
  decline(email: string): Promise<void>
}

export interface Backend {
  /** True when nothing is kept: sample numbers only. */
  sample: boolean
  role: Role
  name: string
  email: string
  watch<K extends CollectionName>(name: K, next: (rows: Collections[K][]) => void, fail: (e: Error) => void): () => void
  put<K extends CollectionName>(name: K, row: Collections[K]): Promise<void>
  remove(name: CollectionName, id: string): Promise<void>
  /** A job and its money, deleted or put back together: all of it or nothing. */
  removeJob(job: Job, money: Entry[]): Promise<void>
  putJob(job: Job, money: Entry[]): Promise<void>
  /** Several sales and expenses, and the stores that are new. */
  putSeveral(entries: Entry[], stores: Store[]): Promise<void>
  removeSeveral(entries: Entry[]): Promise<void>
  /** Saves a receipt picture, given by its address on this device, and gives back its path. */
  savePhoto(id: string, picture: string): Promise<string>
  photoUrl(path: string): Promise<string>
  removePhoto(path: string): Promise<void>
  /** Reads receipts and recordings online. It has to be turned on once for the project. */
  reader: { ready(): Promise<boolean>; read(q: Question): Promise<Answer> }
  team?: Team
  signOut?(): Promise<void>
}

/** Not randomUUID, because browsers leave that out on plain http. */
export const newId = () => Array.from(getRandomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('')
