import { clock, samples, validate, firstSlot } from './schedule.js'

let connection
function database() {
  return (connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('roomly-v1', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('bookings', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  }))
}

// Keep the collision check and write inside the same serialized IndexedDB transaction.
async function transaction(change) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('bookings', change ? 'readwrite' : 'readonly')
    const store = tx.objectStore('bookings')
    const request = store.getAll()
    let result
    tx.onabort = () => reject(tx.error ?? new Error('Transaction aborted'))
    tx.oncomplete = () => resolve(result)
    request.onsuccess = () => {
      result = change ? change(store, request.result) : request.result
    }
  })
}
export const read = () => transaction()
export function commit(booking, owner, remove = false) {
  return transaction((store, entries) => {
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
    store.put({
      ...booking,
      owner,
      title: booking.title.trim(),
      color: 'mine',
      id: booking.id || crypto.randomUUID(),
      revision: (old?.revision ?? 0) + 1,
    })
    return ''
  })
}
