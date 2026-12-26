import type { CollectionName, Collections } from '../types'

export type Role = 'admin' | 'staff'
export type Rows = { [K in CollectionName]: Collections[K][] }

export interface Backend {
  /** True when nothing is kept: sample numbers only. */
  sample: boolean
  role: Role
  name: string
  watch<K extends CollectionName>(name: K, next: (rows: Collections[K][]) => void, fail: (e: Error) => void): () => void
  put<K extends CollectionName>(name: K, row: Collections[K]): Promise<void>
  remove(name: CollectionName, id: string): Promise<void>
  /** Saves a receipt picture and gives back its path. */
  savePhoto(id: string, picture: Blob): Promise<string>
  photoUrl(path: string): Promise<string>
  removePhoto(path: string): Promise<void>
  signOut?(): Promise<void>
}

export const newId = () => crypto.randomUUID()
