<template>
  <view class="demo">
    <view class="intro">
      <text class="name">庭院大床房</text>
      <text class="tag">模拟房态 · 1 间</text>
    </view>
    <shoubian-booking-calendar v-model="stay" :days="days" :today="today" />
    <view class="example">
      <view class="question">满房当天可以离店吗？</view>
      <view class="body">试试从{{ beginText }}入住。{{ fullText }}当晚满房，选这天离店可以住两晚。要是改成{{ laterText }}离店呢？</view>
      <button class="try" @tap="again">从{{ beginText }}开始选</button>
    </view>
    <view class="credit">手边酒店 · 离线演示，不会下单或扣款</view>

    <button class="more" @tap="open = true">试试订两间房 · 最多连住三晚</button>
    <shoubian-booking-calendar
      v-model="groupStay" v-model:visible="open" popup scrollable
      :days="groupDays" :today="today" :rooms="2" :max-nights="3" :badges="badges"
      primary-color="#335479" range-color="#e1edf9" @change="groupResult"
    />
    <view v-if="receipt" class="receipt">{{ receipt }}</view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { dateKey, dayNumber } from '../../uni_modules/shoubian-booking-calendar/lib/stay.js'
import { localDate, shortDate, yuan } from '../../uni_modules/shoubian-booking-calendar/lib/calendar.js'

const today = localDate()
const origin = dayNumber(today)
const begin = dateKey(origin + 1)
const beginText = shortDate(begin)
const fullText = shortDate(dateKey(origin + 3))
const laterText = shortDate(dateKey(origin + 4))
const days = {}

// 从设备当前日期起生成九十个房晚。保留一天缺失数据，方便检查断档。
for (let i = 0; i < 90; i++) {
  if (i === 13) continue
  const key = dateKey(origin + i)
  const weekday = new Date(key + 'T00:00:00Z').getUTCDay()
  days[key] = {
    price: weekday === 5 || weekday === 6 ? 36800 : 28800,
    stock: i % 11 === 3 ? 0 : 2
  }
}
const stay = ref({ start: begin, end: dateKey(origin + 3) })

// 弹窗示例另用一组房态，调整间数不会改变上方单间日历。
const open = ref(false)
const groupStay = ref({ start: '', end: '' })
const receipt = ref('')
const scarce = dateKey(origin + 2)
const groupDays = { ...days, [scarce]: { ...days[scarce], stock: 1 } }
const badges = { [begin]: '特惠', [scarce]: '仅剩1间' }

function groupResult({ start, end, nights, total }) {
  receipt.value = shortDate(start) + '至' + shortDate(end) + '，两间住' + nights + '晚，共' + yuan(total)
}

function again() {
  stay.value = { start: begin, end: '' }
}
</script>

<style scoped>
.demo {
  box-sizing: border-box;
  max-width: 750rpx;
  margin: 0 auto;
  padding: 26rpx 24rpx calc(36rpx + env(safe-area-inset-bottom));
}
.intro { display: flex; align-items: center; justify-content: space-between; margin: 0 6rpx 22rpx; }
.name { font-size: 38rpx; font-weight: 600; letter-spacing: 1rpx; }
.tag { font-size: 23rpx; color: #61756e; }
.example { margin-top: 24rpx; border-radius: 24rpx; padding: 28rpx; background: #eaf2e9; }
.question { font-size: 29rpx; font-weight: 600; color: #17473a; }
.body { color: #3d5d53; font-size: 25rpx; line-height: 1.7; margin: 12rpx 0 18rpx; }
.try { color: #fff; background: #096855; font-size: 26rpx; line-height: 72rpx; border-radius: 36rpx; }
.try::after { border: 0; }
.credit { margin-top: 30rpx; text-align: center; font-size: 22rpx; color: #697972; }
.more { margin-top: 30rpx; font-size: 26rpx; line-height: 72rpx; background: #e1edf9; color: #335479; border-radius: 36rpx; }
.more::after { border: 0; }
.receipt { margin-top: 12rpx; font-size: 25rpx; text-align: center; color: #335479; }
</style>
