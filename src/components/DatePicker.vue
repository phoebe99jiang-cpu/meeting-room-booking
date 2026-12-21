<script setup>
import { computed, ref, watch } from 'vue'
import { CalendarDays, ChevronLeft, ChevronRight, ChevronDown } from '@lucide/vue'
import { t, dateLabel } from '../i18n.js'
import { shiftDay, dayOf } from '../schedule.js'

const day = defineModel({ required: true })
const props = defineProps({ today: String, open: Boolean })
const emit = defineEmits(['toggle', 'close'])
const month = ref('')
watch(
  () => props.open,
  (visible) => {
    if (visible) month.value = day.value.slice(0, 7) + '-01'
  },
)
const dates = computed(() => {
  const first = new Date(month.value).getUTCDay()
  return Array.from({ length: 42 }, (_, n) => shiftDay(month.value, n - first))
})
function move(by) {
  const d = new Date(month.value)
  d.setUTCMonth(d.getUTCMonth() + by)
  month.value = dayOf(d)
}
function choose(d) {
  day.value = d
  emit('close')
}
</script>

<template>
  <div class="dates">
    <button class="control today" @click="choose(today)">{{ t('Today', '今天') }}</button>
    <div class="arrows">
      <button :aria-label="t('Previous day', '前一天')" @click="choose(shiftDay(day, -1))">
        <ChevronLeft />
      </button>
      <button :aria-label="t('Next day', '后一天')" @click="choose(shiftDay(day, 1))">
        <ChevronRight />
      </button>
    </div>
    <div class="popup-anchor">
      <button class="date-title" :aria-expanded="open" @click="emit('toggle')">
        <CalendarDays class="calendar-icon" />
        <span class="wide-date">{{ dateLabel(day) }}</span>
        <span class="short-date">{{ dateLabel(day, true) }}</span>
        <ChevronDown class="chev" />
      </button>
      <div v-if="open" class="popup calendar">
        <div class="month">
          <button :aria-label="t('Previous month', '上个月')" @click="move(-1)"><ChevronLeft /></button>
          <strong>{{
            new Date(month).toLocaleDateString(t('en-US', 'zh-CN'), {
              year: 'numeric',
              month: 'long',
              timeZone: 'UTC',
            })
          }}</strong>
          <button :aria-label="t('Next month', '下个月')" @click="move(1)"><ChevronRight /></button>
        </div>
        <div class="calendar-grid">
          <span v-for="w in t(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], '日一二三四五六')" :key="w">{{
            w
          }}</span>
          <button
            v-for="d in dates"
            :key="d"
            :aria-label="dateLabel(d)"
            :aria-pressed="d === day"
            :class="{ outside: d.slice(0, 7) !== month.slice(0, 7), current: d === today }"
            @click="choose(d)"
          >
            {{ Number(d.slice(-2)) }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
