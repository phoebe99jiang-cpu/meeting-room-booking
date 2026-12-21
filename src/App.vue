<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, shallowRef } from 'vue'
import {
  CalendarDays,
  CalendarCheck,
  MousePointer2,
  Plus,
  MapPin,
  ChevronDown,
  Globe,
  Check,
  Building2,
  Users,
  Monitor,
  Rows3,
  LayoutGrid,
  X,
  Clock3,
  ArrowRight,
  Pencil,
  CalendarX2,
  Trash2,
  CheckCircle2,
  TriangleAlert,
  DoorOpen,
  Calendar,
  UserRound,
  Video,
  Presentation,
} from '@lucide/vue'
import Timeline from './components/Timeline.vue'
import DatePicker from './components/DatePicker.vue'
import BookingForm from './components/BookingForm.vue'
import {
  rooms,
  profiles,
  amenities,
  samples,
  clock,
  time,
  firstSlot,
  findFree,
  pickSlot,
  slotError,
  shiftDay,
  COUNT,
} from './schedule.js'
import { read, commit } from './storage.js'
import { zh, t, floorLabel, seatLabel, message, dateLabel } from './i18n.js'

const now = ref(clock())
const nextDay = () => shiftDay(now.value.day, 1)
const day = ref(now.value.position > COUNT - 1 ? nextDay() : now.value.day)
const owner = ref(profiles[0])
const mine = ref(false)
const cards = ref(false)
const past = ref(false)
const popup = ref('')
const toggle = (key) => (popup.value = popup.value === key ? '' : key)
const dismiss = () => {
  popup.value = ''
}
const dialog = ref(null)
const mode = ref('')
const current = ref(null)
const selection = ref(null)
const pending = ref(false)
const error = ref('')
const failure = ref(false)
const records = shallowRef([])
const toast = ref(null)
const filter = ref({ floor: 0, capacity: 0, equipment: '' })
const active = computed(() => Object.values(filter.value).some(Boolean))
const availableRooms = computed(() =>
  rooms.filter(
    (room) =>
      (!filter.value.floor || room.floor === filter.value.floor) &&
      room.seats >= filter.value.capacity &&
      (!filter.value.equipment || room.equipment.includes(filter.value.equipment)),
  ),
)
const controls = computed(() => [
  {
    key: 'floor',
    icon: Building2,
    values: [0, 3, 4, 5],
    label: (v) => (v ? floorLabel(v) : t('All floors', '全部楼层')),
  },
  {
    key: 'capacity',
    icon: Users,
    values: [0, 2, 4, 6, 8, 10, 12],
    label: (v) => (v ? t(v + '+ seats', v + ' 人以上') : t('Capacity', '容量')),
  },
  {
    key: 'equipment',
    icon: Monitor,
    values: ['', ...Object.keys(amenities)],
    label: (v) => (v ? t(...amenities[v]) : t('Equipment', '设备')),
  },
])
const tools = { screen: Monitor, camera: Video, board: Presentation }
const items = computed(() => [
  ...samples(day.value),
  ...records.value.filter((b) => b.day === day.value),
])
const myRecords = computed(() =>
  records.value
    .filter((b) => b.owner === owner.value)
    .sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start),
)
const ended = (b) => b.day < now.value.day || (b.day === now.value.day && b.end <= now.value.position)
const editable = (b) => b.owner === owner.value && b.start >= firstSlot(b.day, now.value)
const list = computed(() => {
  const rows = myRecords.value.filter((b) => ended(b) === past.value)
  return past.value ? rows.reverse() : rows
})
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('roomly-updates') : null
let timer, toastTimer
function notify(text, warn = false) {
  clearTimeout(toastTimer)
  toast.value = { text, warn }
  toastTimer = setTimeout(() => (toast.value = null), 3600)
}
async function refresh() {
  now.value = clock()
  try {
    records.value = await read()
    failure.value = false
  } catch {
    failure.value = true
  }
}
function outside(e) {
  if (!e.target.closest('.popup-anchor')) dismiss()
}
function escape(e) {
  if (e.key !== 'Escape') return
  if (!popup.value && !mode.value) selection.value = null
  dismiss()
}
onMounted(() => {
  refresh()
  if (channel) channel.onmessage = refresh
  timer = setInterval(() => (now.value = clock()), 1000)
  window.addEventListener('focus', refresh)
  window.addEventListener('pointerdown', outside)
  window.addEventListener('keydown', escape)
})
onUnmounted(() => {
  clearInterval(timer)
  clearTimeout(toastTimer)
  channel?.close()
  window.removeEventListener('focus', refresh)
  window.removeEventListener('pointerdown', outside)
  window.removeEventListener('keydown', escape)
})
function resetFilters() {
  filter.value = { floor: 0, capacity: 0, equipment: '' }
}
function show(page) {
  mine.value = page
  past.value = false
  dismiss()
}
function home() {
  show(false)
  resetFilters()
  cards.value = false
}
function selectUser(user) {
  owner.value = user
  dismiss()
}
function selectFilter(key, value) {
  filter.value[key] = value
  dismiss()
}
function open(kind, data) {
  dismiss()
  toast.value = null
  current.value = data
  mode.value = kind
  error.value = ''
  nextTick(() => {
    if (!dialog.value.open) dialog.value.showModal()
    else dialog.value.querySelector('[autofocus]')?.focus()
  })
}
function close() {
  if (pending.value) return
  dialog.value.close()
  mode.value = ''
  current.value = null
}
function free(room) {
  return findFree(day.value, [room], items.value, now.value)
}
function selectCell(cell) {
  now.value = clock()
  const result = pickSlot(selection.value, cell, items.value, now.value)
  if (result.issue) return notify(message(result.issue), true)
  toast.value = null
  selection.value = result.selection
}
function bookSelection() {
  const range = selection.value
  if (!range) return
  now.value = clock()
  const issue = slotError(range, items.value, now.value)
  if (issue) {
    selection.value = null
    return notify(message(issue), true)
  }
  open('form', { ...range, count: filter.value.capacity || 1 })
}
watch([day, owner, mine, cards], () => {
  selection.value = null
})
watch(availableRooms, (visible) => {
  if (!visible.some((r) => r.id === selection.value?.room)) selection.value = null
})
// An open selection can expire or be booked by someone in a different tab.
watch([now, items], () => {
  if (!selection.value) return
  const issue = slotError(selection.value, items.value, now.value)
  if (issue) {
    selection.value = null
    if (!mode.value) notify(message(issue), true)
  }
})
function book(room) {
  now.value = clock()
  const candidates = room ? [room] : mine.value ? rooms : availableRooms.value
  const date = mine.value ? now.value.day : day.value
  const events = [...samples(date), ...records.value]
  let choice = findFree(date, candidates, events, now.value)
  if (!choice && candidates.length) {
    const fallback = date < now.value.day ? now.value.day : shiftDay(date, 1)
    for (const d of [fallback, shiftDay(fallback, 1)]) {
      choice = findFree(d, candidates, [...samples(d), ...records.value], now.value)
      if (choice) break
    }
  }
  if (!choice) return notify(message('full'), true)
  open('form', { ...choice, count: mine.value ? 1 : filter.value.capacity || 1 })
}
const dialogTitle = computed(
  () =>
    ({
      form: current.value?.id ? t('Edit booking', '修改预约') : t('New booking', '新建预约'),
      room: current.value?.name,
      detail: t('Booking details', '预约详情'),
      cancel: t('Cancel this booking?', '确认取消预约？'),
    })[mode.value],
)
async function save(data, remove = false) {
  if (pending.value) return
  pending.value = true
  error.value = ''
  try {
    error.value = await commit({ ...data }, owner.value, remove)
    await refresh()
    if (error.value) return
    selection.value = null
    channel?.postMessage('changed')
    pending.value = false
    close()
    if (!remove) {
      day.value = data.day
      if (!availableRooms.value.some((r) => r.id === data.room)) resetFilters()
      past.value = false
    }
    notify(
      remove
        ? t('Booking cancelled', '已取消预约')
        : data.id
          ? t('Booking updated', '已更新预约')
          : t('Room booked', '预约成功') +
            ' · ' +
            rooms[data.room].name +
            ' ' +
            time(data.start) +
            ' – ' +
            time(data.end),
    )
  } catch {
    error.value = 'storage'
  } finally {
    pending.value = false
  }
}
watch(owner, () => {
  past.value = false
  dismiss()
})
</script>

<template>
  <header>
    <div class="shell topbar">
      <button class="brand" @click="home" aria-label="Roomly">
        <svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true">
          <path d="M4 29V8.5Q4 6 6.5 6H25Q32 6 32 13V29H26V13Q26 11.8 24.5 11.8H10V29Z" fill="#7b9bff" />
          <path
            d="M4 8Q4 6 6 5.5L19 2Q21.6 1.4 21.6 4V32Q21.6 34.5 19 34L6 30.5Q4 30 4 28Z"
            fill="#305cf5"
          />
          <circle cx="17" cy="18" r="1.65" fill="white" /></svg
        >Roomly
      </button>
      <nav>
        <button :class="{ active: !mine }" @click="show(false)">
          <CalendarDays />{{ t('Schedule', '会议室日程') }}
        </button>
        <button :class="{ active: mine }" @click="show(true)">
          <CalendarCheck />{{ t('My bookings', '我的预约') }}
        </button>
      </nav>
      <div class="account">
        <span class="location"><MapPin />{{ t('Kuala Lumpur HQ', '吉隆坡总部') }}</span>
        <button
          class="language"
          @click="zh = !zh"
          :aria-label="t('切换至中文', 'Switch to English')"
          :title="t('切换至中文', 'Switch to English')"
        >
          <Globe />{{ t('EN', '中文') }}
        </button>
        <div class="popup-anchor">
          <button
            class="avatar"
            @click="toggle('user')"
            :aria-expanded="popup === 'user'"
            :aria-label="t('Switch demo user', '切换演示用户')"
            :title="owner"
          >
            {{
              owner
                .split(' ')
                .map((s) => s[0])
                .join('')
            }}
          </button>
          <div v-if="popup === 'user'" class="popup user-popup">
            <small>{{ t('Switch demo user', '切换演示用户') }}</small>
            <button v-for="p in profiles" :key="p" @click="selectUser(p)">
              {{ p }}<Check v-if="p === owner" />
            </button>
            <p>{{ t('Bookings are stored in this browser.', '预约数据保存在当前浏览器中。') }}</p>
          </div>
        </div>
      </div>
    </div>
  </header>
  <main class="shell">
    <div class="page-heading" :class="{ 'choosing-time': !mine && !cards }">
      <div>
        <h1>{{ mine ? t('My bookings', '我的预约') : t('Room schedule', '会议室日程') }}</h1>
        <p v-if="!mine" class="subtitle">
          <Clock3 />09:00 – 18:00 <i /> {{ t('30-minute slots', '每格 30 分钟') }}
        </p>
      </div>
      <button v-if="mine || cards" class="primary new" @click="book()" :disabled="failure">
        <Plus />{{ t('New booking', '新建预约') }}
      </button>
      <div v-else-if="selection" class="booking-choice">
        <div class="choice-summary" aria-live="polite">
          <strong
            >{{ rooms[selection.room].name }} · {{ time(selection.start) }} –
            {{ time(selection.end) }}</strong
          >
          <span>{{ (selection.end - selection.start) * 30 }} {{ t('min', '分钟') }}</span>
        </div>
        <button
          class="clear"
          :aria-label="t('Clear selection', '清除选择')"
          :title="t('Clear selection', '清除选择')"
          @click="selection = null"
        >
          <X />
        </button>
        <button class="primary new" @click="bookSelection" :disabled="failure">
          <CalendarCheck />{{ t('Book', '预订') }}
        </button>
      </div>
      <div v-else class="pick-hint">
        <MousePointer2 />{{ t('Select up to 4 slots (2 hours)', '最多选 4 格（2 小时）') }}
      </div>
    </div>
    <div v-if="failure" class="warning" role="alert">{{ message('storage') }}</div>
    <template v-if="!mine">
      <div class="toolbar">
        <DatePicker
          v-model="day"
          :today="now.day"
          :open="popup === 'date'"
          @toggle="toggle('date')"
          @close="dismiss"
        />
        <div class="filters">
          <button
            v-if="active"
            class="clear"
            :title="t('Clear filters', '重置筛选')"
            :aria-label="t('Clear filters', '重置筛选')"
            @click="resetFilters"
          >
            <X />
          </button>
          <div class="popup-anchor" v-for="c in controls" :key="c.key">
            <button
              class="control"
              :class="{ chosen: filter[c.key] }"
              :aria-expanded="popup === c.key"
              @click="toggle(c.key)"
            >
              <component :is="c.icon" /><span>{{ c.label(filter[c.key]) }}</span
              ><ChevronDown class="chev" />
            </button>
            <div v-if="popup === c.key" class="popup options">
              <button v-for="v in c.values" :key="v" @click="selectFilter(c.key, v)">
                {{ c.label(v) }}<Check v-if="filter[c.key] === v" />
              </button>
            </div>
          </div>
          <div class="views">
            <button
              :aria-label="t('Timeline', '时间表')"
              :title="t('Timeline', '时间表')"
              :aria-pressed="!cards"
              @click="cards = false"
            >
              <Rows3 />
            </button>
            <button
              :aria-label="t('Room cards', '会议室卡片')"
              :title="t('Room cards', '会议室卡片')"
              :aria-pressed="cards"
              @click="cards = true"
            >
              <LayoutGrid />
            </button>
          </div>
        </div>
      </div>
      <div v-if="!availableRooms.length" class="empty">
        <DoorOpen />
        <h2>{{ t('No rooms match these filters', '没有符合筛选条件的会议室') }}</h2>
        <button class="control" @click="resetFilters">{{ t('Clear filters', '重置筛选') }}</button>
      </div>
      <Timeline
        v-else-if="!cards"
        :now="now"
        :day="day"
        :items="items"
        :rooms="availableRooms"
        :owner="owner"
        :selected="selection"
        @room="open('room', $event)"
        @details="open('detail', $event)"
        @select="selectCell"
      />
      <div v-else class="cards">
        <article v-for="r in availableRooms" :key="r.id">
          <button
            @click="open('room', r)"
            :aria-label="r.name"
            class="photo"
            :class="'pic' + r.id"
          ></button>
          <section>
            <h2>{{ r.name }}</h2>
            <p>{{ floorLabel(r.floor) }} · {{ seatLabel(r.seats) }}</p>
            <div class="amenities">
              <span v-for="a in r.equipment" :key="a"
                ><component :is="tools[a]" />{{ t(...amenities[a]) }}</span
              >
            </div>
            <button class="control" @click="open('room', r)">
              {{
                free(r)
                  ? t('Book from ', '可预订 ') + time(free(r).start)
                  : t('View schedule', '查看日程')
              }}<ArrowRight />
            </button>
          </section>
        </article>
      </div>
    </template>
    <template v-else>
      <div class="tabs">
        <button :aria-pressed="!past" @click="past = false">{{ t('Upcoming', '即将开始') }}</button>
        <button :aria-pressed="past" @click="past = true">{{ t('Past', '历史预约') }}</button>
        <span>{{ owner }}</span>
      </div>
      <div v-if="!list.length" class="empty">
        <CalendarX2 />
        <h2>
          {{
            past
              ? t('No past bookings', '还没有历史预约')
              : t('No upcoming bookings', '还没有即将开始的预约')
          }}
        </h2>
        <button class="control" @click="show(false)">
          {{ t('View schedule', '查看日程') }}<ArrowRight />
        </button>
      </div>
      <div v-else class="bookings">
        <button class="record" v-for="b in list" :key="b.id" @click="open('detail', b)">
          <span class="photo" :class="'pic' + b.room"></span>
          <span
            ><strong>{{ b.title }}</strong
            ><small>{{ rooms[b.room].name }} · {{ floorLabel(rooms[b.room].floor) }}</small></span
          >
          <span
            >{{ dateLabel(b.day, true) }}<small>{{ time(b.start) }} – {{ time(b.end) }} MYT</small></span
          >
          <ArrowRight />
        </button>
      </div>
    </template>
  </main>

  <dialog ref="dialog" aria-labelledby="modal-heading" @cancel.prevent="close" @click.self="close">
    <div class="sheet" v-if="current">
      <div class="modal-top">
        <h2 id="modal-heading">{{ dialogTitle }}</h2>
        <button :aria-label="t('Close', '关闭')" :disabled="pending" @click="close"><X /></button>
      </div>
      <BookingForm
        v-if="mode === 'form'"
        :initial="current"
        :now="now"
        :records="records"
        :pending="pending"
        :error="error"
        @close="close"
        @submit="save"
        @change="error = ''"
      />
      <template v-else-if="mode === 'room'">
        <div class="photo hero" :class="'pic' + current.id"></div>
        <p>{{ floorLabel(current.floor) }} · {{ seatLabel(current.seats) }}</p>
        <div class="amenities">
          <span v-for="a in current.equipment" :key="a"
            ><component :is="tools[a]" />{{ t(...amenities[a]) }}</span
          >
        </div>
        <h3>{{ dateLabel(day, true) }}</h3>
        <div class="room-agenda">
          <button
            v-for="b in items.filter((x) => x.room === current.id).sort((a, b) => a.start - b.start)"
            :key="b.id"
            @click="open('detail', b)"
          >
            <span>{{ time(b.start) }} – {{ time(b.end) }}</span
            ><strong>{{ b.title }}</strong>
          </button>
        </div>
        <button class="primary full" @click="book(current)">
          {{
            free(current)
              ? t('Book this room', '预约此会议室')
              : t('Find next available day', '查找下一个空闲日期')
          }}
        </button>
      </template>
      <template v-else>
        <h3 class="subject">{{ current.title }}</h3>
        <div class="details">
          <span
            ><MapPin />{{ rooms[current.room].name }} · {{ floorLabel(rooms[current.room].floor) }}</span
          >
          <span><Calendar />{{ dateLabel(current.day, true) }}</span>
          <span><Clock3 />{{ time(current.start) }} – {{ time(current.end) }} MYT</span>
          <span><UserRound />{{ current.owner }}</span>
          <span><Users />{{ t('Attendees', '参会人数') }} · {{ current.count }}</span>
        </div>
        <div v-if="error" role="alert" class="warning">{{ message(error) }}</div>
        <div class="actions" v-if="mode === 'cancel'">
          <button class="control" :disabled="pending" @click="open('detail', current)">
            {{ t('Keep booking', '保留预约') }}
          </button>
          <button class="primary danger" :disabled="pending" @click="save(current, true)">
            {{ t('Confirm cancellation', '确认取消') }}
          </button>
        </div>
        <div class="actions" v-else-if="editable(current)">
          <button class="control red" @click="open('cancel', current)">
            <Trash2 />{{ t('Cancel booking', '取消预约') }}
          </button>
          <button class="primary" @click="open('form', current)">
            <Pencil />{{ t('Edit booking', '修改预约') }}
          </button>
        </div>
      </template>
    </div>
  </dialog>
  <Transition
    ><div class="toast" role="status" v-if="toast">
      <TriangleAlert v-if="toast.warn" /><CheckCircle2 v-else />{{ toast.text }}
    </div></Transition
  >
</template>
