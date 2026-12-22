import { useState, useEffect, useCallback, useRef } from 'react'
import { clock } from './schedule'
import { commit, read } from './storage'
import type { BookingDraft, Issue, SavedBooking } from './types'

export function useBookings() {
  const [now, setNow] = useState(() => clock())
  const [records, setRecords] = useState<SavedBooking[]>([])
  const [failure, setFailure] = useState(false)
  const [pending, setPending] = useState(false)
  const channel = useRef<BroadcastChannel | null>(null)
  const request = useRef(0)
  const writing = useRef(false)

  const refresh = useCallback(async () => {
    const version = ++request.current
    setNow(clock())
    try {
      const data = await read()
      if (version !== request.current) return
      setRecords(data)
      setFailure(false)
    } catch {
      if (version === request.current) setFailure(true)
    }
  }, [])

  useEffect(() => {
    void refresh()
    const bus = typeof BroadcastChannel === 'function' ? new BroadcastChannel('roomly-updates') : null
    channel.current = bus
    if (bus) bus.onmessage = refresh
    const timer = window.setInterval(() => setNow(clock()), 1000)
    window.addEventListener('focus', refresh)
    return () => {
      ++request.current
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      bus?.close()
      channel.current = null
    }
  }, [refresh])

  async function write(data: BookingDraft, owner: string, remove: boolean): Promise<Issue | '' | null> {
    if (writing.current) return null
    writing.current = true
    setPending(true)
    try {
      const result = await commit(data, owner, remove)
      if (!result) channel.current?.postMessage('changed')
      await refresh()
      return result
    } catch {
      return 'storage'
    } finally {
      writing.current = false
      setPending(false)
    }
  }
  return { records, now, failure, pending, write }
}
