import type {
  Clock,
  SlotRange,
  Cell,
  Room,
  Equipment,
  Booking,
  SlotIssue,
  ValidationIssue,
  BookingDraft,
} from './types'
// Slot 0 starts at 09:00 MYT. End is exclusive, so adjacent bookings are legal.
export const OPEN = 9
export const COUNT = 18
export const MAX_BOOKING_SLOTS = 4
export const slots = Array.from({ length: COUNT }, (_, i) => i)
export const time = (i: number) =>
  String(OPEN + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00')
export const dayOf = (date: Date) => date.toISOString().slice(0, 10)
export function shiftDay(day: string, by: number) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + by)
  return dayOf(date)
}
export function clock(now = Date.now()): Clock {
  const date = new Date(now + 8 * 3600000)
  const minute = date.getUTCHours() * 60 + date.getUTCMinutes()
  const second = date.getUTCSeconds() + date.getUTCMilliseconds() / 1000
  return { day: dayOf(date), position: ((minute - OPEN * 60) * 60 + second) / 1800 }
}
export function firstSlot(day: string, now: Clock) {
  if (day === now.day) return Math.min(COUNT, Math.max(0, Math.ceil(now.position)))
  return day < now.day ? COUNT : 0
}
export const overlaps = (a: SlotRange, b: SlotRange) =>
  a.day === b.day && a.room === b.room && a.start < b.end && b.start < a.end

// A single cell is both a complete 30-minute booking and a possible range start.
// The second cell is included, while the stored end boundary remains exclusive.
export function pickSlot(
  previous: SlotRange | null,
  cell: Cell,
  bookings: readonly SlotRange[],
  now: Clock,
) {
  const { day, room, start } = cell
  const extend =
    previous &&
    previous.day === day &&
    previous.room === room &&
    previous.end === previous.start + 1 &&
    start > previous.start
  const range = { day, room, start: extend ? previous.start : start, end: start + 1 }
  const issue = slotError(range, bookings, now)
  return { selection: issue ? previous : range, issue }
}

const roomData: [string, number, number, Equipment[]][] = [
  ['Willow', 3, 6, ['screen', 'camera', 'board']],
  ['Skyline', 3, 4, ['board']],
  ['Atlas', 4, 10, ['screen', 'camera', 'board']],
  ['Terra', 4, 4, ['screen', 'board']],
  ['Horizon', 5, 12, ['screen', 'camera']],
  ['Olive', 5, 2, ['screen']],
]
export const rooms: Room[] = roomData.map(([name, floor, seats, equipment], id) => ({
  id,
  name,
  floor,
  seats,
  equipment,
}))
export const profiles = ['Jamie Lee', 'Alex Tan', 'Maya Chan']
export const amenities: Record<Equipment, [string, string]> = {
  screen: ['Display', '显示屏'],
  camera: ['Video conferencing', '视频会议'],
  board: ['Whiteboard', '白板'],
}

const examples: [number, number, number, string, Booking['color']][] = [
  [0, 1, 4, 'Design review', 'blue'],
  [0, 7, 9, 'Product sync', 'mint'],
  [0, 12, 15, 'UX workshop', 'purple'],
  [1, 4, 7, 'Sprint planning', 'purple'],
  [1, 10, 12, 'Client call', 'peach'],
  [1, 15, 17, '1:1 sync', 'blue'],
  [2, 0, 2, 'Team sync', 'mint'],
  [2, 6, 8, 'Brand review', 'peach'],
  [2, 13, 17, 'All hands', 'blue'],
  [3, 2, 4, 'Interview', 'peach'],
  [3, 9, 12, 'Creative session', 'blue'],
  [3, 14, 16, 'Stand-up', 'mint'],
  [4, 3, 6, 'Strategy meeting', 'blue'],
  [4, 8, 10, 'Budget review', 'purple'],
  [4, 12, 14, 'Roadmap', 'peach'],
  [5, 1, 3, 'Coffee chat', 'purple'],
  [5, 5, 7, 'Check-in', 'mint'],
  [5, 11, 13, 'Research sync', 'mint'],
  [5, 16, 18, 'Debrief', 'purple'],
]
// Rotate fixtures by date without changing existing reservations on the next day.
export function samples(day: string): Booking[] {
  const variant = (Date.parse(day) / 86400000) % 3
  return examples.map(([room, start, end, title, color], i) => {
    const offset = variant === 0 ? 0 : variant === 1 ? (end === COUNT ? 0 : 1) : start === 0 ? 0 : -1
    return {
      id: 'sample-' + i,
      room,
      day,
      title,
      color,
      start: start + offset,
      end: end + offset,
      count: Math.min(rooms[room].seats, 2 + (i % 7)),
      owner: ['Nina Wong', 'Sam Lim', 'Noah Chen', 'Amir Ali'][i % 4],
    }
  })
}

export function slotError(b: SlotRange, all: readonly SlotRange[], now: Clock): SlotIssue | '' {
  if (
    !rooms[b.room] ||
    !b.day ||
    !Number.isInteger(b.start) ||
    !Number.isInteger(b.end) ||
    b.start < 0 ||
    b.end > COUNT ||
    b.start >= b.end
  )
    return 'range'
  if (b.start < firstSlot(b.day, now)) return 'past'
  if (b.end - b.start > MAX_BOOKING_SLOTS) return 'duration'
  if (all.some((x) => (!b.id || x.id !== b.id) && overlaps(b, x))) return 'conflict'
  return ''
}
// Stop at the first unavailable cell, even if a later cell is free.
export function latestEnd(booking: Cell & { id?: string }, all: readonly SlotRange[], now: Clock) {
  let end = booking.start
  while (end < COUNT && !slotError({ ...booking, end: end + 1 }, all, now)) end++
  return end
}
export function validate(b: BookingDraft, all: readonly SlotRange[], now: Clock): ValidationIssue | '' {
  return (
    slotError(b, all, now) ||
    (!Number.isInteger(b.count) || b.count < 1 || b.count > rooms[b.room].seats ? 'capacity' : '') ||
    (!b.title.trim() || b.title.trim().length > 60 ? 'title' : '')
  )
}
export function findFree(
  day: string,
  candidates: readonly Room[],
  all: readonly SlotRange[],
  now: Clock,
): SlotRange | null {
  for (const n of [2, 1]) {
    for (let start = firstSlot(day, now); start <= COUNT - n; start++) {
      for (const room of candidates) {
        const range = { day, room: room.id, start, end: start + n }
        if (!slotError(range, all, now)) return range
      }
    }
  }
  return null
}
