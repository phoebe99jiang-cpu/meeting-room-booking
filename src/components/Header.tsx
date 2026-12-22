import { CalendarDays, CalendarCheck, MapPin, Globe, Check } from 'lucide-react'
import { profiles } from '../schedule'
import { useLanguage } from '../i18n'
interface Props {
  mine: boolean
  owner: string
  userOpen: boolean
  home: () => void
  show: (mine: boolean) => void
  toggle: () => void
  select: (user: string) => void
}
export function Header({ mine, owner, userOpen, home, show, toggle, select }: Props) {
  const { t, toggleLanguage } = useLanguage()
  const language = t('切换至中文', 'Switch to English')
  return (
    <header>
      <div className="shell topbar">
        <button className="brand" onClick={home} aria-label="Roomly">
          <svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true">
            <path
              d="M4 29V8.5Q4 6 6.5 6H25Q32 6 32 13V29H26V13Q26 11.8 24.5 11.8H10V29Z"
              fill="#7b9bff"
            />
            <path
              d="M4 8Q4 6 6 5.5L19 2Q21.6 1.4 21.6 4V32Q21.6 34.5 19 34L6 30.5Q4 30 4 28Z"
              fill="#305cf5"
            />
            <circle cx="17" cy="18" r="1.65" fill="white" />
          </svg>
          Roomly
        </button>
        <nav>
          <button className={!mine ? 'active' : ''} onClick={() => show(false)}>
            <CalendarDays />
            {t('Schedule', '会议室日程')}
          </button>
          <button className={mine ? 'active' : ''} onClick={() => show(true)}>
            <CalendarCheck />
            {t('My bookings', '我的预约')}
          </button>
        </nav>
        <div className="account">
          <span className="location">
            <MapPin />
            {t('Kuala Lumpur HQ', '吉隆坡总部')}
          </span>
          <button className="language" onClick={toggleLanguage} aria-label={language} title={language}>
            <Globe />
            {t('EN', '中文')}
          </button>
          <div className="popup-anchor">
            <button
              className="avatar"
              onClick={toggle}
              aria-expanded={userOpen}
              aria-label={t('Switch demo user', '切换演示用户')}
              title={owner}
            >
              {owner
                .split(' ')
                .map((s) => s[0])
                .join('')}
            </button>
            {userOpen && (
              <div className="popup user-popup">
                <small>{t('Switch demo user', '切换演示用户')}</small>
                {profiles.map((p) => (
                  <button key={p} onClick={() => select(p)}>
                    {p}
                    {p === owner && <Check />}
                  </button>
                ))}
                <p>{t('Bookings are stored in this browser.', '预约数据保存在当前浏览器中。')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
