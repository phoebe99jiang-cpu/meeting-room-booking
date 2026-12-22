import { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react'
import type { Issue } from './types'
function labels(zh: boolean) {
  const t = (en: string, cn: string) => (zh ? cn : en)
  const dateLabel = (day: string, short = false) =>
    new Date(day + 'T00:00Z').toLocaleDateString(t('en-US', 'zh-CN'), {
      timeZone: 'UTC',
      weekday: short ? 'short' : 'long',
      month: short ? 'short' : 'long',
      day: 'numeric',
      year: 'numeric',
    })
  const floorLabel = (n: number) => t('Floor ' + n, n + ' 楼')
  const seatLabel = (n: number) => t(n + ' seats', n + ' 人')
  const message = (code: Issue) =>
    ({
      range: t('Choose a valid time between 09:00 and 18:00.', '请选择 09:00 至 18:00 之间的有效时段。'),
      past: t('This time has passed. Choose a future slot.', '该时段已开始，请选择未来时段。'),
      duration: t(
        'Each booking is limited to 2 hours (4 slots). Choose an earlier end time.',
        '单次预约最多 2 小时（4 格），请选择更早的结束时间。',
      ),
      conflict: t(
        'This overlaps another meeting. Choose a free time.',
        '所选时段与已有会议冲突，请重新选择。',
      ),
      capacity: t(
        'Check the number of people or choose a larger room.',
        '请核对参会人数，或改选更大的会议室。',
      ),
      title: t('Enter a meeting title of 1–60 characters.', '请输入 1 至 60 个字符的会议主题。'),
      stale: t(
        'This booking changed in another tab. Close and reopen it.',
        '该预约已在其他标签页更改，请关闭后重新打开。',
      ),
      storage: t(
        'Storage unavailable. Allow browser storage, then reload.',
        '无法访问本地存储，请允许浏览器存储后刷新。',
      ),
      full: t(
        'No slots left for this selection. Try another day or room.',
        '没有符合条件的空闲时段，请选择其他日期或会议室。',
      ),
    })[code]

  return { t, dateLabel, seatLabel, floorLabel, message }
}
type Locale = ReturnType<typeof labels> & { toggleLanguage: () => void }
const Language = createContext<Locale | null>(null)
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [zh, setZh] = useState(() => {
    try {
      return localStorage.getItem('roomly-lang') === 'zh'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-CN' : 'en'
    try {
      localStorage.setItem('roomly-lang', zh ? 'zh' : 'en')
    } catch {
      /* Language switching also works in memory. */
    }
  }, [zh])
  const value = useMemo(() => ({ ...labels(zh), toggleLanguage: () => setZh((z) => !z) }), [zh])
  return <Language.Provider value={value}>{children}</Language.Provider>
}
export function useLanguage() {
  const value = useContext(Language)
  if (!value) throw new Error('Roomly requires LanguageProvider')
  return value
}
