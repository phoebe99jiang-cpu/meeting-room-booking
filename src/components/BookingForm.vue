<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { Clock3, Users, TriangleAlert } from '@lucide/vue'
import {
  rooms,
  slots,
  COUNT,
  latestEnd,
  time,
  validate,
  firstSlot,
  samples,
  overlaps,
} from '../schedule.js'
import { floorLabel, seatLabel, t, message } from '../i18n.js'

const props = defineProps({
  initial: Object,
  records: Array,
  now: Object,
  pending: Boolean,
  error: String,
})
const emit = defineEmits(['submit', 'close', 'change'])
const b = reactive({ title: '', count: 1, ...props.initial })
const all = computed(() => [...samples(b.day || props.now.day), ...props.records])
const earliest = computed(() => firstSlot(b.day, props.now))
const lastEnd = computed(() => latestEnd(b, all.value, props.now))
const taken = (i) => all.value.some((x) => x.id !== b.id && overlaps({ ...b, start: i, end: i + 1 }, x))
const tried = ref(false)
const issue = computed(() => {
  const key = validate(b, all.value, props.now)
  return key === 'title' && !tried.value ? '' : key
})
watch(b, () => emit('change'))
function selectStart(value) {
  const length = Math.max(b.end - b.start, 1)
  b.start = Number(value)
  b.end = Math.min(lastEnd.value, b.start + length)
}
function submit() {
  tried.value = true
  if (!issue.value) emit('submit', { ...b })
}
</script>

<template>
  <form @submit.prevent="submit">
    <fieldset :disabled="pending">
      <label
        >{{ t('Meeting title', '会议主题') }}
        <input
          v-model="b.title"
          autofocus
          maxlength="60"
          required
          :placeholder="t('e.g. Project kickoff', '例如：项目启动会')"
        />
      </label>
      <label
        >{{ t('Meeting room', '会议室') }}
        <select v-model="b.room">
          <option v-for="r in rooms" :key="r.id" :value="r.id">
            {{ r.name }} · {{ floorLabel(r.floor) }} · {{ seatLabel(r.seats) }}
          </option>
        </select>
      </label>
      <div class="pair">
        <label
          >{{ t('Date', '日期') }}<input v-model="b.day" type="date" :min="now.day" required
        /></label>
        <label
          >{{ t('Attendees', '参会人数') }}
          <span class="input-icon"
            ><Users /><input v-model.number="b.count" type="number" min="1" step="1" required
          /></span>
        </label>
      </div>
      <div class="pair">
        <label
          >{{ t('Start time', '开始时间') }}
          <select :value="b.start" @change="selectStart($event.target.value)">
            <option v-for="i in slots" :key="i" :value="i" :disabled="i < earliest || taken(i)">
              {{ time(i) }}{{ taken(i) ? t(' · Busy', ' · 已占用') : '' }}
            </option>
          </select>
        </label>
        <label
          >{{ t('End time', '结束时间') }}
          <select v-model="b.end">
            <option
              v-for="i in COUNT"
              :key="i"
              :value="i"
              :disabled="i <= b.start || i > lastEnd"
            >
              {{ time(i) }}
            </option>
          </select>
        </label>
      </div>
      <div class="duration">
        <Clock3 />{{ Math.max(0, b.end - b.start) * 30 }}
        {{ t('min · 2 h max', '分钟 · 最多 2 小时') }} · {{ t('Kuala Lumpur', '吉隆坡') }} (GMT+8)
      </div>
      <div v-if="issue || error" role="alert" class="warning">
        <TriangleAlert />{{ message(issue || error) }}
      </div>
      <div class="actions">
        <button type="button" class="control" @click="emit('close')">{{ t('Cancel', '取消') }}</button>
        <button class="primary" :disabled="!!issue || pending">
          {{ b.id ? t('Save changes', '保存修改') : t('Confirm booking', '确认预约') }}
        </button>
      </div>
    </fieldset>
  </form>
</template>
