import { clock, samples, validate, firstSlot } from './schedule'
import type { BookingDraft, SavedBooking, ValidationIssue } from './types'

let connection: Promise<IDBDatabase> | undefined
function database() {
  return (connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('roomly-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('bookings', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  }))
}

// Keep the collision check and write inside the same serialized IndexedDB transaction.
async function transaction<T>(
  change: (store: IDBObjectStore, entries: SavedBooking[]) => T,
  mode: IDBTransactionMode,
) {
  const db = await database()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('bookings', mode)
    const store = tx.objectStore('bookings')
    const request = store.getAll()
    let result: T
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'))
    tx.oncomplete = () => resolve(result)
    request.onsuccess = () => {
      result = change(store, request.result)
    }
  })
}
export const read = () => transaction((_store, rows) => rows, 'readonly')
export function commit(booking: BookingDraft, owner: string, remove = false) {
  return transaction<ValidationIssue | 'stale' | ''>((store, entries) => {
    const now = clock()
    const old = entries.find((x) => x.id === booking.id)
    if (booking.id || remove) {
      if (!old || old.owner !== owner || old.revision !== booking.revision) return 'stale'
      if (old.start < firstSlot(old.day, now)) return 'past'
      if (remove) {
        store.delete(old.id)
        return ''
      }
    }
    const issue = validate(booking, [...samples(booking.day), ...entries], now)
    if (issue) return issue
    const next: SavedBooking = {
      ...booking,
      owner,
      title: booking.title.trim(),
      color: 'mine',
      id: booking.id || crypto.randomUUID(),
      revision: (old?.revision ?? 0) + 1,
    }
    store.put(next)
    return ''
  }, 'readwrite')
}
