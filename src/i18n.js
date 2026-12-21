import { ref, watchEffect } from 'vue'

export const zh = ref(false)
try {
  zh.value = localStorage.getItem('roomly-lang') === 'zh'
} catch {}
watchEffect(() => {
  document.documentElement.lang = zh.value ? 'zh-CN' : 'en'
  try {
    localStorage.setItem('roomly-lang', zh.value ? 'zh' : 'en')
  } catch {}
})
export const t = (en, cn) => (zh.value ? cn : en)
export const dateLabel = (day, short = false) =>
  new Date(day + 'T00:00Z').toLocaleDateString(t('en-US', 'zh-CN'), {
    timeZone: 'UTC',
    weekday: short ? 'short' : 'long',
    month: short ? 'short' : 'long',
    day: 'numeric',
    year: 'numeric',
  })
export const floorLabel = (n) => t('Floor ' + n, n + ' 楼')
export const seatLabel = (n) => t(n + ' seats', n + ' 人')
export const message = (code) =>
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
