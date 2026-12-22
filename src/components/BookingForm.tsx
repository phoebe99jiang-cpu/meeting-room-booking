import { useState, useMemo, type FormEvent } from 'react'
import { Clock3, Users, TriangleAlert } from 'lucide-react'
import { rooms, slots, time, samples, firstSlot, latestEnd, validate, overlaps } from '../schedule'
import type { BookingDraft, Clock, SavedBooking, Issue } from '../types'
import { useLanguage } from '../i18n'
interface Props {
  initial: BookingDraft
  records: SavedBooking[]
  now: Clock
  pending: boolean
  error: Issue | ''
  onSubmit: (value: BookingDraft) => void
  onClose: () => void
  onChange: () => void
}
export function BookingForm({
  initial,
  records,
  now,
  pending,
  error,
  onSubmit,
  onClose,
  onChange,
}: Props) {
  const { t, floorLabel, seatLabel, message } = useLanguage()
  const [b, setBooking] = useState(initial)
  const [tried, setTried] = useState(false)
  const all = useMemo(() => [...samples(b.day || now.day), ...records], [b.day, now.day, records])
  const earliest = firstSlot(b.day, now)
  const lastEnd = latestEnd(b, all, now)
  const taken = (i: number) =>
    all.some((x) => x.id !== b.id && overlaps({ ...b, start: i, end: i + 1 }, x))
  const key = validate(b, all, now)
  const issue = key === 'title' && !tried ? '' : key
  const warning = issue || error
  function change(fields: Partial<BookingDraft>) {
    setBooking((prev) => ({ ...prev, ...fields }))
    onChange()
  }
  function chooseStart(start: number) {
    const duration = Math.max(1, b.end - b.start)
    const limit = latestEnd({ ...b, start }, all, now)
    change({ start, end: Math.min(start + duration, limit) })
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTried(true)
    if (!key && !pending) onSubmit(b)
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending}>
        <label>
          {t('Meeting title', '会议主题')}
          <input
            value={b.title}
            onChange={(e) => change({ title: e.target.value })}
            autoFocus
            maxLength={60}
            required
            placeholder={t('e.g. Project kickoff', '例如：项目启动会')}
          />
        </label>
        <label>
          {t('Meeting room', '会议室')}
          <select value={b.room} onChange={(e) => change({ room: Number(e.target.value) })}>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} · {floorLabel(r.floor)} · {seatLabel(r.seats)}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            {t('Date', '日期')}
            <input
              value={b.day}
              onChange={(e) => change({ day: e.target.value })}
              type="date"
              min={now.day}
              required
            />
          </label>
          <label>
            {t('Attendees', '参会人数')}
            <span className="input-icon">
              <Users />
              <input
                value={Number.isNaN(b.count) ? '' : b.count}
                onChange={(e) => change({ count: e.target.valueAsNumber })}
                type="number"
                min="1"
                step="1"
                required
              />
            </span>
          </label>
        </div>
        <div className="pair">
          <label>
            {t('Start time', '开始时间')}
            <select value={b.start} onChange={(e) => chooseStart(Number(e.target.value))}>
              {slots.map((i) => {
                const busy = taken(i)
                return (
                  <option key={i} value={i} disabled={i < earliest || busy}>
                    {time(i)}
                    {busy ? t(' · Busy', ' · 已占用') : ''}
                  </option>
                )
              })}
            </select>
          </label>
          <label>
            {t('End time', '结束时间')}
            <select value={b.end} onChange={(e) => change({ end: Number(e.target.value) })}>
              {slots
                .map((n) => n + 1)
                .map((i) => (
                  <option key={i} value={i} disabled={i <= b.start || i > lastEnd}>
                    {time(i)}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="duration">
          <Clock3 />
          {Math.max(0, b.end - b.start) * 30} {t('min · 2 h max', '分钟 · 最多 2 小时')} ·{' '}
          {t('Kuala Lumpur', '吉隆坡')} (GMT+8)
        </div>
        {warning && (
          <div role="alert" className="warning">
            <TriangleAlert />
            {message(warning)}
          </div>
        )}
        <div className="actions">
          <button type="button" className="control" onClick={onClose}>
            {t('Cancel', '取消')}
          </button>
          <button className="primary" disabled={!!issue || pending}>
            {b.id ? t('Save changes', '保存修改') : t('Confirm booking', '确认预约')}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
