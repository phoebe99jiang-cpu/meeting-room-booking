import { useRef, useLayoutEffect } from 'react'
import { X, MapPin, Calendar, Clock3, UserRound, Users, Pencil, Trash2 } from 'lucide-react'
import { rooms, time, findFree, firstSlot } from '../schedule'
import type { Room, Booking, BookingDraft, SavedBooking, DialogState, Clock, Issue } from '../types'
import { useLanguage } from '../i18n'
import { BookingForm } from './BookingForm'
import { Amenities } from './Rooms'

interface Props {
  state: DialogState
  now: Clock
  day: string
  owner: string
  items: Booking[]
  records: SavedBooking[]
  pending: boolean
  error: Issue | ''
  clearError: () => void
  open: (state: DialogState) => void
  close: () => void
  book: (room: Room) => void
  save: (data: BookingDraft, remove?: boolean) => void
}
export function BookingDialog({
  state,
  now,
  day,
  owner,
  items,
  records,
  pending,
  error,
  clearError,
  open,
  close,
  book,
  save,
}: Props) {
  const { t, floorLabel, seatLabel, dateLabel, message } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    el.showModal()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    if (state.kind === 'form') dialog.current?.querySelector('input')?.focus()
  }, [state.kind])
  function renderPanel() {
    if (state.kind === 'form') {
      return {
        title: state.initial.id ? t('Edit booking', '修改预约') : t('New booking', '新建预约'),
        content: (
          <BookingForm
            initial={state.initial}
            now={now}
            records={records}
            pending={pending}
            error={error}
            onClose={close}
            onChange={clearError}
            onSubmit={save}
          />
        ),
      }
    }
    if (state.kind === 'room') {
      const room = state.room
      const agenda = items.filter((x) => x.room === room.id).sort((a, b) => a.start - b.start)
      return {
        title: room.name,
        content: (
          <>
            <div className={'photo hero pic' + room.id} />
            <p>
              {floorLabel(room.floor)} · {seatLabel(room.seats)}
            </p>
            <Amenities room={room} />
            <h3>{dateLabel(day, true)}</h3>
            <div className="room-agenda">
              {agenda.map((b) => (
                <button key={b.id} onClick={() => open({ kind: 'detail', booking: b })}>
                  <span>
                    {time(b.start)} – {time(b.end)}
                  </span>
                  <strong>{b.title}</strong>
                </button>
              ))}
            </div>
            <button className="primary full" onClick={() => book(room)}>
              {findFree(day, [room], items, now)
                ? t('Book this room', '预约此会议室')
                : t('Find next available day', '查找下一个空闲日期')}
            </button>
          </>
        ),
      }
    }
    const { booking: b } = state
    const cancel = state.kind === 'cancel'
    const editable = b.owner === owner && b.start >= firstSlot(b.day, now)
    return {
      title: cancel ? t('Cancel this booking?', '确认取消预约？') : t('Booking details', '预约详情'),
      content: (
        <>
          <h3 className="subject">{b.title}</h3>
          <div className="details">
            <span>
              <MapPin />
              {rooms[b.room].name} · {floorLabel(rooms[b.room].floor)}
            </span>
            <span>
              <Calendar />
              {dateLabel(b.day, true)}
            </span>
            <span>
              <Clock3 />
              {time(b.start)} – {time(b.end)} MYT
            </span>
            <span>
              <UserRound />
              {b.owner}
            </span>
            <span>
              <Users />
              {t('Attendees', '参会人数')} · {b.count}
            </span>
          </div>
          {error && (
            <div role="alert" className="warning">
              {message(error)}
            </div>
          )}
          {cancel ? (
            <div className="actions">
              <button
                className="control"
                disabled={pending}
                onClick={() => open({ kind: 'detail', booking: b })}
              >
                {t('Keep booking', '保留预约')}
              </button>
              <button className="primary danger" disabled={pending} onClick={() => save(b, true)}>
                {t('Confirm cancellation', '确认取消')}
              </button>
            </div>
          ) : (
            editable && (
              <div className="actions">
                <button className="control red" onClick={() => open({ kind: 'cancel', booking: b })}>
                  <Trash2 />
                  {t('Cancel booking', '取消预约')}
                </button>
                <button className="primary" onClick={() => open({ kind: 'form', initial: b })}>
                  <Pencil />
                  {t('Edit booking', '修改预约')}
                </button>
              </div>
            )
          )}
        </>
      ),
    }
  }
  const { title, content } = renderPanel()
  return (
    <dialog
      ref={dialog}
      aria-labelledby="modal-heading"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.currentTarget === e.target) close()
      }}
    >
      <div className="sheet">
        <div className="modal-top">
          <h2 id="modal-heading">{title}</h2>
          <button aria-label={t('Close', '关闭')} disabled={pending} onClick={close}>
            <X />
          </button>
        </div>
        {content}
      </div>
    </dialog>
  )
}
