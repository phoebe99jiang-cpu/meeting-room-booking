import { useRef, useState, useLayoutEffect, type CSSProperties } from 'react'
import { Users, Plus, Check, MousePointer2, Clock3, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../i18n'
import { time, slots, COUNT, firstSlot } from '../schedule'
import type { Room, Booking, Cell, SlotRange, Clock } from '../types'

interface Viewport {
  width: number
  step: number
  left: number
  atEnd: boolean
}
interface Props {
  rooms: Room[]
  day: string
  now: Clock
  items: Booking[]
  owner: string
  selected: SlotRange | null
  onRoom: (r: Room) => void
  onDetails: (b: Booking) => void
  onSelect: (cell: Cell) => void
}

// Keep labels visible when the pinned room column clips the start of an event.
function eventStyle(b: Booking, { step, left, width }: Viewport): CSSProperties {
  const length = (b.end - b.start) * step
  const offset = Math.max(0, left - b.start * step)
  const remaining = Math.min(length - offset, width + left - b.start * step)
  const padding = Math.min(length - 18, offset + (remaining < 142 ? 7 : 14))
  const clippedRight = Math.max(0, b.end * step - left - width)
  return {
    left: (100 * b.start) / COUNT + '%',
    width: (100 * (b.end - b.start)) / COUNT + '%',
    paddingLeft: padding,
    paddingRight: Math.max(6, Math.min(length - padding - 6, clippedRight + 6)),
  }
}
function useTimetable(initialSlot: number) {
  const scroller = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<Viewport>({ width: 0, step: 108, left: 0, atEnd: false })
  // A new date mounts a new timetable. Clock ticks must not pull the user back to "now".
  const start = useRef(initialSlot)
  useLayoutEffect(() => {
    const el = scroller.current
    const labels = el?.querySelector<HTMLElement>('.labels')
    if (!el || !labels) return
    let first = true
    function resize() {
      if (!el || !labels) return
      const width = el.clientWidth - labels.offsetWidth
      if (width <= 0) return
      const visible = Math.max(1, Math.floor(width / (width < 500 ? 95 : 104)))
      const step = width / visible
      el.style.setProperty('--half', step + 'px')
      if (first) {
        first = false
        el.scrollLeft = Math.max(0, (start.current - Math.floor(visible * 0.39)) * step)
      }
      setView({
        width,
        step,
        left: el.scrollLeft,
        atEnd: el.scrollWidth - el.clientWidth - el.scrollLeft < 2,
      })
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    observer.observe(labels)
    return () => observer.disconnect()
  }, [])
  function syncScroll() {
    const el = scroller.current
    if (!el) return
    const left = el.scrollLeft,
      atEnd = el.scrollWidth - el.clientWidth - left < 2
    setView((prev) => ({ ...prev, left, atEnd }))
  }
  function page(direction: number) {
    const el = scroller.current
    if (!el) return
    const count = Math.max(1, Math.round(view.width / view.step) - 1)
    el.scrollTo({
      left: (Math.round(el.scrollLeft / view.step) + direction * count) * view.step,
      behavior: 'smooth',
    })
  }
  return { scroller, view, syncScroll, page }
}
export function Timeline({
  rooms,
  day,
  now,
  items,
  owner,
  selected,
  onRoom,
  onDetails,
  onSelect,
}: Props) {
  const { t, floorLabel, seatLabel } = useLanguage()
  const earliest = firstSlot(day, now)
  const business = day === now.day && now.position >= 0 && now.position < COUNT
  const { scroller, view, syncScroll, page } = useTimetable(business ? earliest : 0)
  return (
    <div className="board">
      <div
        className="table-scroll"
        ref={scroller}
        onScroll={syncScroll}
        tabIndex={0}
        aria-label={t('Room timetable', '会议室时间表')}
      >
        <div className="timetable">
          <div className="labels">
            <div className="room-label">
              {t('Rooms', '会议室')} <span>{rooms.length}</span>
              <div className="scroll-controls">
                <button
                  disabled={view.left < 1}
                  aria-label={t('Earlier times', '更早时段')}
                  onClick={() => page(-1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  disabled={view.atEnd}
                  aria-label={t('Later times', '更晚时段')}
                  onClick={() => page(1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
            {rooms.map((r) => (
              <button className="room" key={r.id} onClick={() => onRoom(r)}>
                <span className={'photo pic' + r.id} />
                <span>
                  <strong>{r.name}</strong>
                  <small>
                    {floorLabel(r.floor)} <i /> <Users /> {seatLabel(r.seats)}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <div className="tracks">
            <div className="hours">
              {slots.map((i) => (
                <span key={i} title={time(i) + ' – ' + time(i + 1)}>
                  {time(i)}
                </span>
              ))}
            </div>
            {rooms.map((r) => {
              const row = items.filter((x) => x.room === r.id)
              const range = selected?.room === r.id ? selected : null
              return (
                <div key={r.id} className="track">
                  {slots.map((i) => {
                    const pressed = range !== null && i >= range.start && i < range.end
                    const first = range?.start === i,
                      last = range?.end === i + 1
                    return (
                      <button
                        key={i}
                        className={[
                          'slot',
                          i < earliest ? 'expired' : '',
                          first ? 'first' : '',
                          last ? 'last' : '',
                        ]
                          .join(' ')
                          .trim()}
                        aria-pressed={pressed}
                        title={i < earliest ? t('Time passed', '不可预约，时段已开始') : undefined}
                        disabled={i < earliest || row.some((x) => x.start <= i && i < x.end)}
                        aria-label={r.name + ' ' + time(i) + ' – ' + time(i + 1)}
                        onClick={() => onSelect({ room: r.id, start: i, day })}
                      >
                        {pressed ? (
                          <>
                            {(first || last) && <Check />}
                            <span>{time(i)}</span>
                          </>
                        ) : (
                          <span className="hover-slot">
                            <Plus />
                            {time(i)}
                          </span>
                        )}
                      </button>
                    )
                  })}
                  {row.map((b) => {
                    const compact =
                      Math.min(b.end, (view.left + view.width) / view.step) -
                        Math.max(b.start, view.left / view.step) <
                      1.1
                    const color = b.color === 'mine' && owner !== b.owner ? 'blue' : b.color
                    return (
                      <button
                        key={b.id}
                        className={'event ' + color + (compact ? ' compact' : '')}
                        style={eventStyle(b, view)}
                        title={b.title + ' · ' + time(b.start) + ' – ' + time(b.end) + ' · ' + b.owner}
                        onClick={() => onDetails(b)}
                      >
                        <strong>{b.title}</strong>
                        <small>
                          {time(b.start)} – {time(b.end)}
                        </small>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="board-foot">
        <span>
          <MousePointer2 />
          {selected && selected.end - selected.start > 1
            ? t(
                'Click another slot to start over, or choose Book',
                '点击其他空闲格重新选时，或点击右上角“预订”',
              )
            : t(
                'Click the first and last slots to book up to 2 hours (4 slots)',
                '点击起止格选时，单次最多预订 2 小时（4 格）',
              )}
        </span>
        {!!earliest && (
          <span className="past-key">
            <i />
            {t('Past time', '已过时段')}
          </span>
        )}
        <span>
          <Clock3 />
          {t('Kuala Lumpur time (GMT+8)', '吉隆坡时间 (GMT+8)')}
        </span>
      </div>
    </div>
  )
}
