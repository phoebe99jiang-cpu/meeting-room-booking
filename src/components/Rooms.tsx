import { ArrowRight, Monitor, Video, Presentation, CalendarX2 } from 'lucide-react'
import { amenities, findFree, rooms, time } from '../schedule'
import { useLanguage } from '../i18n'
import type { Room, Booking, SavedBooking, Clock } from '../types'

const icons = { screen: Monitor, camera: Video, board: Presentation }
export function Amenities({ room }: { room: Room }) {
  const { t } = useLanguage()
  return (
    <div className="amenities">
      {room.equipment.map((a) => {
        const Icon = icons[a]
        return (
          <span key={a}>
            <Icon />
            {t(...amenities[a])}
          </span>
        )
      })}
    </div>
  )
}
interface CardsProps {
  day: string
  rooms: Room[]
  now: Clock
  items: Booking[]
  onRoom: (r: Room) => void
}
export function RoomCards({ rooms, day, now, items, onRoom }: CardsProps) {
  const { t, floorLabel, seatLabel } = useLanguage()
  return (
    <div className="cards">
      {rooms.map((r) => {
        const free = findFree(day, [r], items, now)
        return (
          <article key={r.id}>
            <button className={'photo pic' + r.id} onClick={() => onRoom(r)} aria-label={r.name} />
            <section>
              <h2>{r.name}</h2>
              <p>
                {floorLabel(r.floor)} · {seatLabel(r.seats)}
              </p>
              <Amenities room={r} />
              <button className="control" onClick={() => onRoom(r)}>
                {free ? t('Book from ', '可预订 ') + time(free.start) : t('View schedule', '查看日程')}
                <ArrowRight />
              </button>
            </section>
          </article>
        )
      })}
    </div>
  )
}
interface ListProps {
  owner: string
  records: SavedBooking[]
  now: Clock
  past: boolean
  onPast: (past: boolean) => void
  onSchedule: () => void
  onDetails: (booking: Booking) => void
}
export function MyBookings({ owner, records, now, past, onPast, onSchedule, onDetails }: ListProps) {
  const { t, dateLabel, floorLabel } = useLanguage()
  const ended = (b: Booking) => b.day < now.day || (b.day === now.day && b.end <= now.position)
  const list = records
    .filter((b) => b.owner === owner && ended(b) === past)
    .sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)
  if (past) list.reverse()
  return (
    <>
      <div className="tabs">
        <button aria-pressed={!past} onClick={() => onPast(false)}>
          {t('Upcoming', '即将开始')}
        </button>
        <button aria-pressed={past} onClick={() => onPast(true)}>
          {t('Past', '历史预约')}
        </button>
        <span>{owner}</span>
      </div>
      {!list.length ? (
        <div className="empty">
          <CalendarX2 />
          <h2>
            {past
              ? t('No past bookings', '还没有历史预约')
              : t('No upcoming bookings', '还没有即将开始的预约')}
          </h2>
          <button className="control" onClick={onSchedule}>
            {t('View schedule', '查看日程')}
            <ArrowRight />
          </button>
        </div>
      ) : (
        <div className="bookings">
          {list.map((b) => (
            <button className="record" key={b.id} onClick={() => onDetails(b)}>
              <span className={'photo pic' + b.room} />
              <span>
                <strong>{b.title}</strong>
                <small>
                  {rooms[b.room].name} · {floorLabel(rooms[b.room].floor)}
                </small>
              </span>
              <span>
                {dateLabel(b.day, true)}
                <small>
                  {time(b.start)} – {time(b.end)} MYT
                </small>
              </span>
              <ArrowRight />
            </button>
          ))}
        </div>
      )}
    </>
  )
}
