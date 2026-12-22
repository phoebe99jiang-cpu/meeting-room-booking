import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'
import { dayOf, shiftDay } from '../schedule'
import { useLanguage } from '../i18n'

interface Props {
  day: string
  today: string
  open: boolean
  onToggle: () => void
  choose: (day: string) => void
}
function MonthGrid({ day, today, choose }: Pick<Props, 'day' | 'today' | 'choose'>) {
  const { t, dateLabel } = useLanguage()
  const [month, setMonth] = useState(day.slice(0, 7) + '-01')
  const first = new Date(month).getUTCDay()
  const dates = Array.from({ length: 42 }, (_, n) => shiftDay(month, n - first))
  function move(by: number) {
    const d = new Date(month)
    d.setUTCMonth(d.getUTCMonth() + by)
    setMonth(dayOf(d))
  }
  return (
    <div className="popup calendar">
      <div className="month">
        <button aria-label={t('Previous month', '上个月')} onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        <strong>
          {new Date(month).toLocaleDateString(t('en-US', 'zh-CN'), {
            year: 'numeric',
            month: 'long',
            timeZone: 'UTC',
          })}
        </strong>
        <button aria-label={t('Next month', '下个月')} onClick={() => move(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="calendar-grid">
        {t('Su Mo Tu We Th Fr Sa', '日 一 二 三 四 五 六')
          .split(' ')
          .map((w) => (
            <span key={w}>{w}</span>
          ))}
        {dates.map((d) => (
          <button
            key={d}
            aria-label={dateLabel(d)}
            aria-pressed={d === day}
            className={[
              d.slice(0, 7) !== month.slice(0, 7) ? 'outside' : '',
              d === today ? 'current' : '',
            ].join(' ')}
            onClick={() => choose(d)}
          >
            {Number(d.slice(-2))}
          </button>
        ))}
      </div>
    </div>
  )
}
export function DatePicker({ day, today, open, onToggle, choose }: Props) {
  const { t, dateLabel } = useLanguage()
  return (
    <div className="dates">
      <button className="control today" onClick={() => choose(today)}>
        {t('Today', '今天')}
      </button>
      <div className="arrows">
        <button aria-label={t('Previous day', '前一天')} onClick={() => choose(shiftDay(day, -1))}>
          <ChevronLeft />
        </button>
        <button aria-label={t('Next day', '后一天')} onClick={() => choose(shiftDay(day, 1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="popup-anchor">
        <button className="date-title" aria-expanded={open} onClick={onToggle}>
          <CalendarDays className="calendar-icon" />
          <span className="wide-date">{dateLabel(day)}</span>
          <span className="short-date">{dateLabel(day, true)}</span>
          <ChevronDown className="chev" />
        </button>
        {open && <MonthGrid day={day} today={today} choose={choose} />}
      </div>
    </div>
  )
}
