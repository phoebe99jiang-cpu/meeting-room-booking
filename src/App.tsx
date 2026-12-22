import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  CalendarCheck,
  Clock3,
  MousePointer2,
  Plus,
  X,
  DoorOpen,
  TriangleAlert,
  CheckCircle2,
} from 'lucide-react'
import { useLanguage } from './i18n'
import { useBookings } from './useBookings'
import {
  rooms,
  profiles,
  COUNT,
  time,
  samples,
  shiftDay,
  clock,
  findFree,
  pickSlot,
  slotError,
} from './schedule'
import type { Room, SlotRange, Cell, Menu, BookingDraft, Booking, DialogState, Issue } from './types'
import { Header } from './components/Header'
import { Toolbar, emptyFilters } from './components/Toolbar'
import { Timeline } from './components/Timeline'
import { RoomCards, MyBookings } from './components/Rooms'
import { BookingDialog } from './components/BookingDialog'

export default function App() {
  const { t, message } = useLanguage()
  const { now, records, write, failure, pending } = useBookings()
  const [day, setDay] = useState(() => (now.position > COUNT - 1 ? shiftDay(now.day, 1) : now.day))
  const [owner, setOwner] = useState(profiles[0])
  const [mine, setMine] = useState(false)
  const [past, setPast] = useState(false)
  const [cards, setCards] = useState(false)
  const [filters, setFilters] = useState(emptyFilters)
  const [menu, setMenu] = useState<Menu>(null)
  const [selection, setSelection] = useState<SlotRange | null>(null)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [error, setError] = useState<Issue | ''>('')
  const [toast, setToast] = useState<{ text: string; warn: boolean } | null>(null)
  const notify = useCallback((text: string, warn = false) => setToast({ text, warn }), [])
  const visible = useMemo(
    () =>
      rooms.filter(
        (r) =>
          (!filters.floor || r.floor === filters.floor) &&
          r.seats >= filters.capacity &&
          (!filters.equipment || r.equipment.includes(filters.equipment)),
      ),
    [filters],
  )
  const items = useMemo(() => [...samples(day), ...records.filter((b) => b.day === day)], [day, records])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (e.target instanceof Element && !e.target.closest('.popup-anchor')) setMenu(null)
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (!menu && !dialog) setSelection(null)
      setMenu(null)
    }
    window.addEventListener('pointerdown', outside)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('keydown', escape)
    }
  }, [menu, dialog])

  // A clock tick or a write in another tab can invalidate an existing selection.
  useEffect(() => {
    if (!selection) return
    if (!visible.some((r) => r.id === selection.room)) {
      setSelection(null)
      return
    }
    const issue = slotError(selection, items, now)
    if (issue) {
      setSelection(null)
      if (!dialog) notify(message(issue), true)
    }
  }, [selection, visible, items, now, dialog, message, notify])
  function show(next: boolean) {
    if (next !== mine) setSelection(null)
    setMine(next)
    setMenu(null)
    setPast(false)
  }
  function home() {
    show(false)
    setFilters(emptyFilters)
    setCards(false)
  }
  function chooseDay(next: string) {
    if (next !== day) setSelection(null)
    setDay(next)
    setMenu(null)
  }
  function selectOwner(user: string) {
    if (user !== owner) setSelection(null)
    setOwner(user)
    setMenu(null)
    setPast(false)
  }
  function open(state: DialogState) {
    setMenu(null)
    setError('')
    setToast(null)
    setDialog(state)
  }
  const showDetails = (booking: Booking) => open({ kind: 'detail', booking })
  const showRoom = (room: Room) => open({ kind: 'room', room })
  function selectCell(cell: Cell) {
    const result = pickSlot(selection, cell, items, clock())
    if (result.issue) return notify(message(result.issue), true)
    setToast(null)
    setSelection(result.selection)
  }
  function newBooking(range: SlotRange) {
    open({ kind: 'form', initial: { ...range, title: '', count: mine ? 1 : filters.capacity || 1 } })
  }
  function bookSelection() {
    if (!selection) return
    const issue = slotError(selection, items, clock())
    if (issue) {
      setSelection(null)
      notify(message(issue), true)
      return
    }
    newBooking(selection)
  }
  function book(room?: Room) {
    const at = clock()
    const candidates = room ? [room] : mine ? rooms : visible
    const date = mine ? at.day : day
    const fallback = date < at.day ? at.day : shiftDay(date, 1)
    for (const d of [date, fallback, shiftDay(fallback, 1)]) {
      const slot = findFree(d, candidates, [...samples(d), ...records], at)
      if (slot) {
        newBooking(slot)
        return
      }
    }
    notify(message('full'), true)
  }
  async function save(data: BookingDraft, remove = false) {
    setError('')
    const issue = await write(data, owner, remove)
    if (issue === null) return
    if (issue) {
      setError(issue)
      return
    }
    setSelection(null)
    setDialog(null)
    if (!remove) {
      setDay(data.day)
      if (!visible.some((r) => r.id === data.room)) setFilters(emptyFilters)
      setPast(false)
    }
    notify(
      remove
        ? t('Booking cancelled', '已取消预约')
        : data.id
          ? t('Booking updated', '已更新预约')
          : t('Room booked', '预约成功') +
            ' · ' +
            rooms[data.room].name +
            ' ' +
            time(data.start) +
            ' – ' +
            time(data.end),
    )
  }
  const clear = t('Clear selection', '清除选择')
  return (
    <>
      <Header
        mine={mine}
        owner={owner}
        userOpen={menu === 'user'}
        home={home}
        show={show}
        select={selectOwner}
        toggle={() => setMenu(menu === 'user' ? null : 'user')}
      />
      <main className="shell">
        <div className={'page-heading' + (!mine && !cards ? ' choosing-time' : '')}>
          <div>
            <h1>{mine ? t('My bookings', '我的预约') : t('Room schedule', '会议室日程')}</h1>
            {!mine && (
              <p className="subtitle">
                <Clock3 />
                09:00 – 18:00 <i /> {t('30-minute slots', '每格 30 分钟')}
              </p>
            )}
          </div>
          {mine || cards ? (
            <button className="primary new" onClick={() => book()} disabled={failure}>
              <Plus />
              {t('New booking', '新建预约')}
            </button>
          ) : selection ? (
            <div className="booking-choice">
              <div className="choice-summary" aria-live="polite">
                <strong>
                  {rooms[selection.room].name} · {time(selection.start)} – {time(selection.end)}
                </strong>
                <span>
                  {(selection.end - selection.start) * 30} {t('min', '分钟')}
                </span>
              </div>
              <button
                className="clear"
                aria-label={clear}
                title={clear}
                onClick={() => setSelection(null)}
              >
                <X />
              </button>
              <button className="primary new" onClick={bookSelection} disabled={failure}>
                <CalendarCheck />
                {t('Book', '预订')}
              </button>
            </div>
          ) : (
            <div className="pick-hint">
              <MousePointer2 />
              {t('Select up to 4 slots (2 hours)', '最多选 4 格（2 小时）')}
            </div>
          )}
        </div>
        {failure && (
          <div role="alert" className="warning">
            {message('storage')}
          </div>
        )}
        {mine ? (
          <MyBookings
            records={records}
            owner={owner}
            now={now}
            past={past}
            onPast={setPast}
            onDetails={showDetails}
            onSchedule={() => show(false)}
          />
        ) : (
          <>
            <Toolbar
              day={day}
              today={now.day}
              menu={menu}
              filters={filters}
              cards={cards}
              onDay={chooseDay}
              onMenu={setMenu}
              onFilters={setFilters}
              onView={(next) => {
                if (next !== cards) setSelection(null)
                setCards(next)
              }}
            />
            {!visible.length ? (
              <div className="empty">
                <DoorOpen />
                <h2>{t('No rooms match these filters', '没有符合筛选条件的会议室')}</h2>
                <button className="control" onClick={() => setFilters(emptyFilters)}>
                  {t('Clear filters', '重置筛选')}
                </button>
              </div>
            ) : cards ? (
              <RoomCards rooms={visible} day={day} items={items} now={now} onRoom={showRoom} />
            ) : (
              <Timeline
                key={day}
                day={day}
                rooms={visible}
                items={items}
                now={now}
                owner={owner}
                selected={selection}
                onRoom={showRoom}
                onDetails={showDetails}
                onSelect={selectCell}
              />
            )}
          </>
        )}
      </main>
      {dialog && (
        <BookingDialog
          state={dialog}
          records={records}
          day={day}
          items={items}
          now={now}
          owner={owner}
          pending={pending}
          error={error}
          clearError={() => setError('')}
          open={open}
          close={() => {
            if (!pending) setDialog(null)
          }}
          book={book}
          save={save}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast.warn ? <TriangleAlert /> : <CheckCircle2 />}
          {toast.text}
        </div>
      )}
    </>
  )
}
