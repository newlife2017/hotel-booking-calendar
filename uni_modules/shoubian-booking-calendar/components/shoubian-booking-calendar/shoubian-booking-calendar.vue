<template>
  <view class="booking">
    <view class="summary">
      <view>
        <text class="label">入住</text>
        <text class="date">{{ inText }}</text>
      </view>
      <view class="connector">
        <view class="line" />
        <text class="duration">{{ duration }}</text>
        <view class="line" />
      </view>
      <view class="right">
        <text class="label">离店</text>
        <text class="date">{{ outText }}</text>
      </view>
    </view>

    <view class="heading">
      <button class="arrow" aria-label="上个月" :disabled="month <= first" @tap="move(-1)">
        <view class="chevron left" />
      </button>
      <text class="month">{{ grid.title }}</text>
      <button class="arrow" aria-label="下个月" :disabled="month >= last" @tap="move(1)">
        <view class="chevron" />
      </button>
    </view>

    <view class="week">
      <text v-for="item in weekdays" :key="item" class="weekday">{{ item }}</text>
    </view>
    <view class="days">
      <view v-for="item in grid.cells" :key="item.key" :class="item.styleName"
        :aria-label="item.label" @tap="pick(item)">
        <text class="number">{{ item.number }}</text>
        <text class="caption">{{ item.caption }}</text>
      </view>
    </view>

    <view class="row">
      <view>
        <text class="label">房费合计</text>
        <text class="total">{{ total }}</text>
      </view>
      <button v-if="start" class="clear" @tap="clear">重选日期</button>
    </view>
    <view class="hint" :class="{ warning: warning }">{{ hint }}</view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { dayNumber, quote } from '../../lib/stay.js'
import { explain, lastMonth, localDate, monthGrid, monthOf, pickDate, shortDate, yuan } from '../../lib/calendar.js'

const props = defineProps({
  days: { type: Object, required: true },
  modelValue: { type: Object, default: () => ({ start: '', end: '' }) },
  today: { type: String, default: localDate }
})
const emit = defineEmits(['update:modelValue', 'change', 'reject'])
const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const today = computed(() => Number.isFinite(dayNumber(props.today)) ? props.today : localDate())
const first = computed(() => monthOf(today.value))
const last = computed(() => lastMonth(props.days, today.value))
const month = ref(first.value)
const start = ref('')
const end = ref('')
const notice = ref('')

watch(() => props.modelValue, value => {
  const incoming = value || {}
  const begin = incoming.start || ''
  const finish = incoming.end || ''
  if (start.value === begin && end.value === finish) return
  start.value = begin
  end.value = finish
  notice.value = ''
  const target = Number.isFinite(dayNumber(begin)) ? monthOf(begin) : first.value
  month.value = Math.max(first.value, Math.min(last.value, target))
}, { deep: true, immediate: true })

watch([first, last], () => {
  month.value = Math.max(first.value, Math.min(last.value, month.value))
})
watch(() => props.days, () => { notice.value = '' }, { deep: true })

const bill = computed(() => start.value && end.value ? quote(props.days, start.value, end.value) : null)
const grid = computed(() => monthGrid(month.value, props.days, today.value, start.value, end.value))
const inText = computed(() => shortDate(start.value))
const outText = computed(() => shortDate(end.value))
const expired = computed(() => Boolean(start.value && start.value < today.value))
const valid = computed(() => !expired.value && bill.value && bill.value.ok)
const total = computed(() => valid.value ? yuan(bill.value.total) : '—')
const duration = computed(() => valid.value ? bill.value.nights + ' 晚' : '至')
const warning = computed(() => {
  if (notice.value) return notice.value
  if (expired.value) return '入住日期已过，请重选。'
  return bill.value && !bill.value.ok ? explain(bill.value) : ''
})
const hint = computed(() => {
  if (warning.value) return warning.value
  if (valid.value) return '共 ' + bill.value.nights + ' 晚，离店当天不计房费。'
  if (start.value) return '请选择离店日期。满房日也可离店。'
  return '先选入住日，再选离店日。日期下方为当晚房价。'
})

function move(step) {
  month.value = Math.max(first.value, Math.min(last.value, month.value + step))
  notice.value = ''
}

function update(begin, finish) {
  start.value = begin
  end.value = finish
  notice.value = ''
  emit('update:modelValue', { start: begin, end: finish })
}

function clear() {
  update('', '')
  month.value = first.value
}

function pick(item) {
  if (item.past || !item.number) return
  const result = pickDate(props.days, expired.value ? '' : start.value, end.value, item.key)
  if (result.ok === false) {
    notice.value = explain(result)
    emit('reject', result)
    return
  }
  update(result.start, result.end)
  if (result.ok) emit('change', result)
}
</script>

<style scoped>
.booking {
  color: #1d3530;
  background: #fff;
  border: 1px solid #e6ebe7;
  border-radius: 32rpx;
  padding: 26rpx 18rpx;
  box-shadow: 0 12rpx 42rpx rgba(27, 66, 53, 0.055);
  font-variant-numeric: tabular-nums;
}
.summary, .heading, .row, .connector, .week, .days {
  display: flex;
  align-items: center;
}
.summary, .heading, .row { justify-content: space-between; }
.summary {
  padding: 22rpx 28rpx;
  background: #096855;
  border-radius: 20rpx;
  color: #fff;
}
.label { display: block; color: #647670; font-size: 23rpx; }
.summary .label { color: #c9e7db; }
.date { display: block; margin-top: 7rpx; font-size: 34rpx; font-weight: 600; }
.right { text-align: right; }
.line { width: 30rpx; height: 1px; background: #78ab9d; }
.duration { color: #f4f9f6; font-size: 24rpx; padding: 0 13rpx; }
.heading { padding: 20rpx 7rpx 10rpx; }
.month { font-size: 32rpx; font-weight: 600; }
.arrow, .clear {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 25rpx;
  color: #096855;
  font-weight: 500;
  background: #edf6f1;
}
.arrow::after, .clear::after { border: 0; }
.arrow { width: 66rpx; height: 66rpx; border-radius: 100%; }
.arrow[disabled] { background: transparent; color: #cbd4d0; }
.chevron {
  width: 14rpx;
  height: 14rpx;
  border-top: 3rpx solid currentColor;
  border-right: 3rpx solid currentColor;
  transform: rotate(45deg);
  margin-right: 5rpx;
}
.left { transform: rotate(-135deg); margin-right: 0; margin-left: 5rpx; }
.weekday, .cell, .space {
  box-sizing: border-box;
  width: 14.2857%;
  text-align: center;
}
.weekday { color: #70817c; font-size: 23rpx; line-height: 60rpx; }
.days { flex-wrap: wrap; }
.cell, .space {
  height: 92rpx;
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin: 3rpx 0;
}
.number { font-size: 29rpx; font-weight: 500; line-height: 38rpx; }
.caption {
  font-size: 20rpx;
  line-height: 30rpx;
  height: 30rpx;
  color: #39635a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.weekend .number, .weekday:first-child, .weekday:last-child { color: #9c5b24; }
.unavailable .caption { color: #a56139; }
.past { color: #c2ccc7; }
.between { background: #e5f4eb; }
.picked { background: #096855; color: #fff; border-radius: 16rpx; }
.picked .caption { color: #e6fcf0; }
.row { margin-top: 20rpx; padding: 22rpx 12rpx 16rpx; border-top: 1px solid #ebefec; }
.total { display: block; color: #096855; font-size: 42rpx; font-weight: 600; margin-top: 4rpx; }
.clear { padding: 0 26rpx; height: 68rpx; border-radius: 34rpx; }
.hint { margin: 0 12rpx; color: #61756e; font-size: 24rpx; line-height: 36rpx; }
.warning { color: #994320; }
</style>
