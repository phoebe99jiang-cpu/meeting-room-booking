import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {
  clock,
  time,
  COUNT,
  firstSlot,
  latestEnd,
  validate,
  slotError,
  samples,
  shiftDay,
  rooms,
  overlaps,
  findFree,
  pickSlot,
} from '../src/schedule'
import { commit, read } from '../src/storage'

const day = '2026-08-31'
const now = { day, position: 0 }
const sample = { day, title: 'Design', start: 3, end: 6, room: 0, count: 4 }

const cell = (start: number, room = 0) => ({ start, room, day })
test('end choices stop at the next meeting, closing time or the two-hour limit', () => {
  assert.equal(latestEnd(cell(1), [sample], now), 3)
  assert.equal(latestEnd(cell(1, 1), [sample], now), 5)
  assert.equal(latestEnd(cell(17), [], now), 18)
})
test('end choices account for stale starts and ignore the meeting being edited', () => {
  const original = { ...sample, id: 'original' }
  assert.equal(latestEnd(original, [original], now), 7)
  assert.equal(latestEnd(cell(3), [original], now), 3)
  assert.equal(latestEnd(cell(3), [], { day, position: 3.1 }), 3)
})
test('one click selects 30 minutes and a second includes the entire final cell', () => {
  const first = pickSlot(null, cell(2), [], now).selection
  assert.deepEqual(first, { ...cell(2), end: 3 })
  const range = pickSlot(first, cell(4), [], now).selection
  assert.ok(range)
  assert.deepEqual([time(range.start), time(range.end)], ['10:00', '11:30'])
})
test('four slots are allowed, including a booking ending at 18:00', () => {
  const first = pickSlot(null, cell(14), [], now).selection
  const result = pickSlot(first, cell(17), [], now)
  assert.deepEqual(result, { selection: { ...cell(14), end: 18 }, issue: '' })
  assert.equal(validate({ ...sample, start: 14, end: 18 }, [], now), '')
})
test('a fifth slot is rejected without losing the start or preventing a shorter retry', () => {
  const first = pickSlot(null, cell(0), [], now).selection
  const tooLong = pickSlot(first, cell(4), [], now)
  assert.deepEqual(tooLong, { selection: first, issue: 'duration' })
  assert.equal(pickSlot(tooLong.selection, cell(3), [], now).selection?.end, 4)
  assert.equal(validate({ ...sample, start: 0, end: 5 }, [], now), 'duration')
})
test('a third click starts over, including inside an existing range or in another room', () => {
  const range = { ...cell(1), end: 5 }
  for (const target of [cell(3), cell(7), cell(9, 1)]) {
    assert.deepEqual(pickSlot(range, target, [], now).selection, { ...target, end: target.start + 1 })
  }
})
test('switching rooms or choosing an earlier cell replaces the first click', () => {
  const first = { ...cell(4), end: 5 }
  assert.deepEqual(pickSlot(first, cell(7, 1), [], now).selection, { ...cell(7, 1), end: 8 })
  assert.deepEqual(pickSlot(first, cell(1), [], now).selection, { ...cell(1), end: 2 })
})
test('a selection cannot cross a reservation or start in a past slot', () => {
  const first = { ...cell(1), end: 2 }
  const busy = { ...sample, start: 2, end: 3 }
  assert.deepEqual(pickSlot(first, cell(4), [busy], now), { selection: first, issue: 'conflict' })
  assert.deepEqual(pickSlot(null, cell(1), [], { day, position: 1.1 }), {
    selection: null,
    issue: 'past',
  })
})

test('18 half-hour slots from 09:00 through 18:00', () => {
  assert.equal(COUNT, 18)
  assert.deepEqual([0, 1, 17, 18].map(time), ['09:00', '09:30', '17:30', '18:00'])
  assert.equal(slotError({ ...sample, start: 17, end: 18 }, [], now), '')
  assert.equal(slotError({ ...sample, end: 19 }, [], now), 'range')
  assert.equal(slotError({ ...sample, end: 3 }, [], now), 'range')
  assert.equal(slotError({ ...sample, start: 3.5 }, [], now), 'range')
})
test('KL date rolls over independently of the system time zone', () => {
  assert.equal(clock(Date.parse('2026-08-31T16:00:00Z')).day, '2026-09-01')
  assert.equal(shiftDay('2028-03-01', -1), '2028-02-29')
})
test('14:10 MYT blocks 14:00 but leaves 14:30 open', () => {
  const t = clock(Date.parse(day + 'T06:10:00Z'))
  assert.equal(firstSlot(day, t), 11)
  assert.equal(slotError({ ...sample, start: 10, end: 11 }, [], t), 'past')
  assert.equal(slotError({ ...sample, start: 11, end: 12 }, [], t), '')
  assert.equal(firstSlot(day, clock(Date.parse(day + 'T06:30:00Z'))), 11)
  assert.equal(firstSlot(day, clock(Date.parse(day + 'T06:30:01Z'))), 12)
})
test('all past dates and the closing boundary are blocked', () => {
  assert.equal(firstSlot(shiftDay(day, -1), now), 18)
  assert.equal(firstSlot(day, { day, position: 18 }), 18)
  assert.equal(firstSlot(shiftDay(day, 1), now), 0)
  assert.equal(firstSlot(day, { day, position: -1 }), 0)
})
test('intervals are half-open and scoped by date and room', () => {
  for (const [start, end, expected] of [
    [1, 3, false],
    [6, 8, false],
    [1, 4, true],
    [5, 8, true],
    [3, 6, true],
    [2, 7, true],
    [4, 5, true],
  ] as const) {
    assert.equal(overlaps(sample, { ...sample, start, end }), expected)
  }
  assert.equal(overlaps(sample, { ...sample, room: 1 }), false)
  assert.equal(overlaps(sample, { ...sample, day: shiftDay(day, 1) }), false)
})
test('a busy interval inside a longer selection blocks it, except during self-edit', () => {
  const busy = { ...sample, start: 4, end: 5, id: 'a' }
  assert.equal(slotError(sample, [busy], now), 'conflict')
  assert.equal(slotError({ ...sample, id: 'a' }, [busy], now), '')
})
test('capacity and whitespace validation', () => {
  assert.equal(validate({ ...sample, count: 7 }, [], now), 'capacity')
  assert.equal(validate({ ...sample, count: 0 }, [], now), 'capacity')
  assert.equal(validate({ ...sample, count: 1.5 }, [], now), 'capacity')
  assert.equal(validate({ ...sample, title: ' ' }, [], now), 'title')
})
test('sample meetings stay in range and never overlap', () => {
  for (let i = 0; i < 7; i++) {
    const events = samples(shiftDay(day, i))
    for (const e of events) assert.equal(validate(e, events, now), '')
  }
})
test('free-slot search falls back to a single remaining half-hour', () => {
  assert.equal(findFree(day, rooms, [], { day, position: 17 })?.end, 18)
  assert.equal(findFree(day, rooms, [], { day, position: 18 }), null)
})
test('parallel bookings, ownership, stale edits, cancellations and persistence', async () => {
  const d = shiftDay(clock().day, 1)
  const range = findFree(d, rooms, samples(d), clock())
  assert.ok(range)
  const data = { ...range, title: 'Demo', count: 1 }
  assert.equal(await commit({ ...data, start: 0, end: 5 }, 'A'), 'duration')
  assert.equal((await read()).length, 0)
  const results = await Promise.all(['A', 'B'].map((user) => commit(data, user)))
  assert.deepEqual(results.sort(), ['', 'conflict'])
  const [entry] = await read()
  assert.equal(await commit({ ...entry, start: 0, end: 5 }, entry.owner), 'duration')
  assert.deepEqual((await read())[0], entry)
  assert.equal(await commit(entry, 'someone else', true), 'stale')
  assert.equal(await commit({ ...entry, title: 'Edit' }, entry.owner), '')
  assert.equal(await commit(entry, entry.owner, true), 'stale')
  const [updated] = await read()
  assert.equal(updated.title, 'Edit')
  assert.equal(await commit(updated, entry.owner, true), '')
  assert.equal((await read()).length, 0)
  assert.equal(await commit({ ...data, day: shiftDay(clock().day, -1) }, 'A'), 'past')
})
