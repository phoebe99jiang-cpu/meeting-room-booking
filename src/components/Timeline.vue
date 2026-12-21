<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { Users, Plus, Check, MousePointer2, Clock3, ChevronLeft, ChevronRight } from '@lucide/vue'
import { t, floorLabel, seatLabel } from '../i18n.js'
import { time, slots, COUNT, firstSlot } from '../schedule.js'

const props = defineProps({
  rooms: Array,
  day: String,
  now: Object,
  items: Array,
  owner: String,
  selected: Object,
})
const emit = defineEmits(['details', 'select', 'room'])
const isSelected = (room, i) =>
  props.selected?.room === room && i >= props.selected.start && i < props.selected.end
const scroller = ref(null)
const atStart = ref(true)
const atEnd = ref(false)
const scrollLeft = ref(0)
const viewWidth = ref(0)
const stepWidth = ref(108)
function sizeColumns() {
  const el = scroller.value
  const width = el.clientWidth - el.querySelector('.labels').offsetWidth
  viewWidth.value = width
  // Show whole cells at common viewport widths without shrinking long days to fit.
  const visible = Math.max(1, Math.floor(width / (width < 500 ? 95 : 104)))
  stepWidth.value = width / visible
  el.style.setProperty('--half', stepWidth.value + 'px')
  checkScroll()
}
function eventStyle(b) {
  const length = (b.end - b.start) * stepWidth.value
  const offset = Math.max(0, scrollLeft.value - b.start * stepWidth.value)
  const remaining = Math.min(
    length - offset,
    viewWidth.value + scrollLeft.value - b.start * stepWidth.value,
  )
  const padding = Math.min(length - 18, offset + (remaining < 142 ? 7 : 14))
  const clippedRight = Math.max(0, b.end * stepWidth.value - scrollLeft.value - viewWidth.value)
  const right = Math.max(6, Math.min(length - padding - 6, clippedRight + 6))
  return { ...span(b.start, b.end), paddingLeft: padding + 'px', paddingRight: right + 'px' }
}
function checkScroll() {
  const el = scroller.value
  if (!el) return
  scrollLeft.value = el.scrollLeft
  atStart.value = el.scrollLeft < 1
  atEnd.value = el.scrollWidth - el.clientWidth - el.scrollLeft < 2
}
function scrollPage(direction) {
  const el = scroller.value
  const width = el.clientWidth - el.querySelector('.labels').offsetWidth
  const count = Math.max(1, Math.round(width / stepWidth.value) - 1)
  el.scrollTo({
    left: (Math.round(el.scrollLeft / stepWidth.value) + direction * count) * stepWidth.value,
    behavior: 'smooth',
  })
}
function positionDay() {
  const el = scroller.value
  const width = el.clientWidth - el.querySelector('.labels').offsetWidth
  const step = el.querySelector('.track').offsetWidth / COUNT
  const offset = earliest.value - Math.floor((width * 0.39) / step)
  el.scrollLeft = isBusinessTime.value ? Math.max(0, offset * step) : 0
  checkScroll()
}
onMounted(() => {
  sizeColumns()
  positionDay()
  window.addEventListener('resize', sizeColumns)
})
onUnmounted(() => window.removeEventListener('resize', sizeColumns))
const earliest = computed(() => firstSlot(props.day, props.now))
const isBusinessTime = computed(
  () => props.day === props.now.day && props.now.position >= 0 && props.now.position < COUNT,
)
const span = (start, end) => ({
  left: (start * 100) / COUNT + '%',
  width: ((end - start) * 100) / COUNT + '%',
})
watch(
  () => props.day,
  () => nextTick(positionDay),
)
</script>

<template>
  <div class="board">
    <div
      class="table-scroll"
      ref="scroller"
      @scroll="checkScroll"
      tabindex="0"
      :aria-label="t('Room timetable', '会议室时间表')"
    >
      <div class="timetable">
        <div class="labels">
          <div class="room-label">
            {{ t('Rooms', '会议室') }} <span>{{ rooms.length }}</span>
            <div class="scroll-controls">
              <button
                :disabled="atStart"
                :aria-label="t('Earlier times', '更早时段')"
                @click="scrollPage(-1)"
              >
                <ChevronLeft />
              </button>
              <button
                :disabled="atEnd"
                :aria-label="t('Later times', '更晚时段')"
                @click="scrollPage(1)"
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <button class="room" v-for="r in rooms" :key="r.id" @click="emit('room', r)">
            <span class="photo" :class="'pic' + r.id"></span>
            <span
              ><strong>{{ r.name }}</strong>
              <small>{{ floorLabel(r.floor) }} <i /> <Users /> {{ seatLabel(r.seats) }}</small>
            </span>
          </button>
        </div>
        <div class="tracks">
          <div class="hours">
            <span v-for="i in slots" :key="i" :title="time(i) + ' – ' + time(i + 1)">{{ time(i) }}</span>
          </div>
          <div v-for="r in rooms" :key="r.id" class="track">
            <button
              v-for="i in slots"
              :key="i"
              class="slot"
              :class="{
                expired: i < earliest,
                first: selected?.room === r.id && selected.start === i,
                last: selected?.room === r.id && selected.end === i + 1,
              }"
              :aria-pressed="isSelected(r.id, i)"
              :title="i < earliest ? t('Time passed', '不可预约，时段已开始') : undefined"
              :disabled="i < earliest || items.some((x) => x.room === r.id && x.start <= i && x.end > i)"
              :aria-label="r.name + ' ' + time(i) + ' – ' + time(i + 1)"
              @click="emit('select', { room: r.id, start: i, day })"
            >
              <template v-if="isSelected(r.id, i)">
                <Check v-if="selected.start === i || selected.end === i + 1" />
                <span>{{ time(i) }}</span>
              </template>
              <span v-else class="hover-slot"><Plus />{{ time(i) }}</span>
            </button>
            <button
              v-for="b in items.filter((x) => x.room === r.id)"
              :key="b.id"
              class="event"
              :class="[
                b.color === 'mine' && owner !== b.owner ? 'blue' : b.color,
                {
                  compact:
                    Math.min(b.end, (scrollLeft + viewWidth) / stepWidth) -
                      Math.max(b.start, scrollLeft / stepWidth) <
                    1.1,
                },
              ]"
              :style="eventStyle(b)"
              :title="b.title + ' · ' + time(b.start) + ' – ' + time(b.end) + ' · ' + b.owner"
              @click="emit('details', b)"
            >
              <strong>{{ b.title }}</strong>
              <small>{{ time(b.start) }} – {{ time(b.end) }}</small>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="board-foot">
      <span
        ><MousePointer2 />{{
          selected && selected.end - selected.start > 1
            ? t(
                'Click another slot to start over, or choose Book',
                '点击其他空闲格重新选时，或点击右上角“预订”',
              )
            : t(
                'Click the first and last slots to book up to 2 hours (4 slots)',
                '点击起止格选时，单次最多预订 2 小时（4 格）',
              )
        }}</span
      >
      <span v-if="earliest" class="past-key"><i />{{ t('Past time', '已过时段') }}</span>
      <span><Clock3 />{{ t('Kuala Lumpur time (GMT+8)', '吉隆坡时间 (GMT+8)') }}</span>
    </div>
  </div>
</template>
