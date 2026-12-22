export type Equipment = 'screen' | 'camera' | 'board'
export interface Room {
  id: number
  name: string
  floor: number
  seats: number
  equipment: readonly Equipment[]
}
export interface RoomFilters {
  floor: number
  capacity: number
  equipment: Equipment | ''
}
export interface Clock {
  day: string
  position: number
}
export interface Cell {
  day: string
  room: number
  start: number
}
export interface SlotRange extends Cell {
  end: number
  id?: string
}
export interface BookingDraft extends SlotRange {
  title: string
  count: number
  revision?: number
}
export interface Booking extends BookingDraft {
  id: string
  owner: string
  color: 'blue' | 'mint' | 'purple' | 'peach' | 'mine'
}
export interface SavedBooking extends Booking {
  revision: number
  color: 'mine'
}
export type SlotIssue = 'range' | 'past' | 'duration' | 'conflict'
export type ValidationIssue = SlotIssue | 'capacity' | 'title'
export type Issue = ValidationIssue | 'stale' | 'storage' | 'full'
export type DialogState =
  | { kind: 'room'; room: Room }
  | { kind: 'form'; initial: BookingDraft }
  | { kind: 'detail' | 'cancel'; booking: Booking }
export type Menu = 'user' | 'date' | keyof RoomFilters | null
